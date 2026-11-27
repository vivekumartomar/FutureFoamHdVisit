import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import type { ImageStorage } from './storage.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { fileTypeFromBuffer } from 'file-type';
import type { PrismaClient, VisitImage } from '../generated/prisma/client.js';
import { AppError, notFound } from './errors.js';
import { object, text } from './validation.js';
import { requireActor } from '../auth/sessions.js';
import { transaction, visibleVisit } from './routes.js';
const allowed: Record<string, string> = {
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  bmp: 'image/bmp',
};
export const maxImageBytes = 10_000_000;
const dto = (image: VisitImage) => ({
  id: image.id,
  visitId: image.visitId,
  originalName: image.originalName,
  mimeType: image.mimeType,
  sizeBytes: image.sizeBytes,
});
function param(request: FastifyRequest, key: string) {
  return text(object(request.params)[key], key, 36);
}
export function registerImages(app: FastifyInstance, db: PrismaClient, storage: ImageStorage) {
  app.get('/api/v1/visits/:visitId/images', async (request) => {
    const actor = requireActor(request),
      visitId = param(request, 'visitId');
    await visibleVisit(db, visitId, actor);
    return {
      data: (
        await db.visitImage.findMany({
          where: { visitId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })
      ).map(dto),
    };
  });
  app.post('/api/v1/visits/:visitId/images', async (request, reply) => {
    const actor = requireActor(request),
      visitId = param(request, 'visitId');
    await visibleVisit(db, visitId, actor);
    const file = await request.file({ limits: { fileSize: maxImageBytes, files: 1, fields: 0 } });
    if (!file) throw new AppError(400, 'IMAGE_REQUIRED', 'Please select an image file.');
    const name = basename(file.filename.replaceAll('\\', '/'));
    const extension = name.split('.').at(-1)?.toLowerCase() ?? '';
    const data = await file.toBuffer();
    if (file.file.truncated || data.length > maxImageBytes)
      throw new AppError(413, 'IMAGE_TOO_LARGE', 'The maximum image size is 10 MB.');
    const detected = await fileTypeFromBuffer(data).catch(() => undefined);
    if (!allowed[extension] || !detected || detected.mime !== allowed[extension])
      throw new AppError(
        415,
        'IMAGE_TYPE',
        `Incorrect file type for following file(s) as mentioned below. Invalid attachment uploads - ${name}. Please upload file with correct extensions - gif/jpg/png/bmp/jpeg.`,
      );
    if (name.length > 255) throw new AppError(400, 'IMAGE_NAME', 'The file name is too long.');
    const storageKey = `${randomUUID()}.${extension}`;
    await storage.put(storageKey, data);
    try {
      const image = await transaction(db, async (tx) => {
        await visibleVisit(tx, visitId, actor);
        return tx.visitImage.create({
          data: {
            visitId,
            uploadedById: actor.id,
            originalName: name,
            storageKey,
            mimeType: detected.mime,
            sizeBytes: data.length,
          },
        });
      });
      return reply.code(201).send({ data: dto(image) });
    } catch (error) {
      await storage.remove(storageKey).catch(() => undefined);
      throw error;
    }
  });
  app.get('/api/v1/visits/:visitId/images/:imageId', async (request, reply) => {
    const actor = requireActor(request),
      visitId = param(request, 'visitId');
    await visibleVisit(db, visitId, actor);
    const image = await db.visitImage.findFirst({
      where: { id: param(request, 'imageId'), visitId },
    });
    if (!image) notFound();
    if (!/^[a-f0-9-]{36}\.(gif|jpg|jpeg|png|bmp)$/.test(image.storageKey)) notFound();
    let data: Buffer;
    try {
      data = await storage.read(image.storageKey);
    } catch {
      notFound();
    }
    reply
      .header('Cache-Control', 'private, no-store')
      .header('X-Content-Type-Options', 'nosniff')
      .type(image.mimeType);
    return reply.send(data);
  });
  app.delete('/api/v1/visits/:visitId/images/:imageId', async (request) => {
    const actor = requireActor(request),
      visitId = param(request, 'visitId'),
      id = param(request, 'imageId');
    const image = await transaction(db, async (tx) => {
      await visibleVisit(tx, visitId, actor);
      const row = await tx.visitImage.findFirst({ where: { id, visitId } });
      if (!row) notFound();
      await tx.visitImage.delete({ where: { id } });
      return row;
    });
    if (/^[a-f0-9-]{36}\.(gif|jpg|jpeg|png|bmp)$/.test(image.storageKey)) {
      await storage
        .remove(image.storageKey)
        .catch(() => app.log.warn({ imageId: id }, 'Image file cleanup requires retry.'));
    }
    return { data: { id, deleted: true } };
  });
}

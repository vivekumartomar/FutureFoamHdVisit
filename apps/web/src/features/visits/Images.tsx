import { FormNotification } from '../../components/Notification';
import { useEffect, useState } from 'react';
import { MESSAGES, type ImageDto, type VisitDto } from '@hd-visit/shared';
import { Modal, ConfirmDialog } from '../../components/Modal';
import { Field } from '../../components/Field';
import { api } from '../auth/api';
export function UploadImage({
  visit,
  onClose,
  onSaved,
}: {
  visit: VisitDto;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [chosenName, setChosenName] = useState('');
  const [file, setFile] = useState<File | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  function choose(value: File | null) {
    setError('');
    setChosenName(value?.name ?? '');
    setFile(null);
    if (!value) return;
    if (!/\.(gif|jpg|png|bmp|jpeg)$/i.test(value.name)) {
      setError(
        `Incorrect file type for following file(s) as mentioned below. Invalid attachment uploads - ${value.name}. Please upload file with correct extensions - gif/jpg/png/bmp/jpeg.`,
      );
      return;
    }
    if (value.size > 10_000_000) {
      setError('The maximum image size is 10 MB.');
      return;
    }
    setFile(value);
  }
  async function upload() {
    if (!file) return;
    setBusy(true);
    setError('');
    const data = new FormData();
    data.set('file', file);
    try {
      await api(`/visits/${visit.id}/images`, { method: 'POST', body: data });
      onSaved(MESSAGES.imageAdded);
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.invalid);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Upload Image"
      kind="upload"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={!file || busy}
            onClick={() => {
              void upload();
            }}
          >
            Upload
          </button>
          <button type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
        </>
      }
    >
      <Field label="Upload Image">
        <div className="upload-file-control">
          <input
            type="text"
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            placeholder="Upload Image"
            value={chosenName}
          />
          <span className="upload-file-icon" aria-hidden="true">
            ↥
          </span>
          <input
            className="upload-native-input"
            type="file"
            aria-label="Upload Image"
            accept=".gif,.jpg,.png,.bmp,.jpeg"
            onChange={(e) => choose(e.target.files?.[0] ?? null)}
          />
        </div>
      </Field>
      {error && <FormNotification message={error} onDismiss={() => setError('')} />}
    </Modal>
  );
}
export function ImageViewer({
  visit,
  onClose,
  onNotice,
}: {
  visit: VisitDto;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const [images, setImages] = useState<ImageDto[]>([]),
    [index, setIndex] = useState(0),
    [confirm, setConfirm] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void api<ImageDto[]>(`/visits/${visit.id}/images`)
      .then((rows) => {
        if (active) setImages(rows);
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : MESSAGES.invalid);
      });
    return () => {
      active = false;
    };
  }, [visit.id]);
  const image = images[index];
  async function remove() {
    if (!image) return;
    setBusy(true);
    try {
      await api(`/visits/${visit.id}/images/${image.id}`, { method: 'DELETE' });
      const remaining = images.filter((i) => i.id !== image.id);
      setConfirm(false);
      setImages(remaining);
      setIndex(Math.min(index, Math.max(0, remaining.length - 1)));
      onNotice(MESSAGES.imageDeleted);
      if (!remaining.length) onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.invalid);
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Modal
        title={`Store Visits Images For Store# ${visit.store.storeNumber}`}
        kind="image"
        onClose={onClose}
        busy={busy}
        footer={
          <button type="button" disabled={!image} onClick={() => setConfirm(true)}>
            Delete
          </button>
        }
      >
        <div className="image-viewer">
          {index > 0 && (
            <button
              type="button"
              className="image-previous"
              aria-label="Previous image"
              onClick={() => setIndex(index - 1)}
            >
              ‹
            </button>
          )}
          {image && (
            <img
              src={`/api/v1/visits/${visit.id}/images/${image.id}`}
              onError={() => setError('The image could not be loaded.')}
              alt={`Visit image ${index + 1} for Store# ${visit.store.storeNumber}`}
            />
          )}{' '}
          {index < images.length - 1 && (
            <button
              type="button"
              className="image-next"
              aria-label="Next image"
              onClick={() => setIndex(index + 1)}
            >
              ›
            </button>
          )}
        </div>
        {error && <FormNotification message={error} onDismiss={() => setError('')} />}
      </Modal>
      {confirm && (
        <ConfirmDialog
          title="Confirmation"
          message={MESSAGES.deleteImage}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            void remove();
          }}
          busy={busy}
        />
      )}
    </>
  );
}

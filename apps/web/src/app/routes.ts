import { createElement } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import { NotFoundPage } from './NotFoundPage';
import { ProtectedLayout } from './ProtectedLayout';
import { LoginRoute } from '../features/auth/LoginRoute';
import { StoresPage } from '../features/stores/StoresPage';
import { UsersPage } from '../features/users/UsersPage';
import { VisitsPage } from '../features/visits/VisitsPage';
export function createAppRoutes(): RouteObject[] {
  return [
    { path: '/', element: createElement(Navigate, { to: '/stores', replace: true }) },
    { path: '/login', element: createElement(LoginRoute) },
    {
      element: createElement(ProtectedLayout),
      children: [
        { path: '/stores', element: createElement(StoresPage) },
        { path: '/stores/:storeId/visits', element: createElement(VisitsPage) },
        { path: '/visits', element: createElement(VisitsPage) },
        { path: '/settings/users', element: createElement(UsersPage) },
      ],
    },
    { path: '*', element: createElement(NotFoundPage) },
  ];
}

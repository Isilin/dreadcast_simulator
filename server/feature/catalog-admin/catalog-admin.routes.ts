import { createRoute, z } from '@hono/zod-openapi';

import { requireAdmin, type Auth, type User } from '../../platform/auth.js';
import { noStore } from '../../platform/cache.js';
import {
  mapDbError,
  toInternalError,
  type DbError,
} from '../../platform/db-error.js';
import {
  badRequest,
  conflict,
  errorResponses,
  notFound,
  type HttpError,
} from '../../platform/http-errors.js';
import { invalidRequestAs } from '../../platform/request-validation.js';
import {
  featureRouter,
  jsonBody,
  jsonContent,
  middlewares,
} from '../../platform/router.js';
import type { CatalogRepo } from '../catalog/catalog.repo.js';
import { Item, Kit, Race } from '../catalog/catalog.schema.js';
import type { CatalogAdminRepo } from './catalog-admin.repo.js';
import {
  CatalogIdParams,
  Deleted,
  ItemFields,
  KitFields,
  NewItem,
  NewKit,
  RaceFields,
  RaceParams,
} from './catalog-admin.schema.js';

export interface CatalogAdminDeps {
  readonly catalog: CatalogRepo;
  readonly catalogAdmin: (admin: User) => CatalogAdminRepo;
}

/** First validation message, for the form of the admin page. */
const invalid = (subject: string) =>
  invalidRequestAs((error) => {
    const [issue] = error.issues;
    const where = issue?.path.join('.');
    return badRequest(
      issue
        ? `${subject} invalide (${where || 'corps'} : ${issue.message}).`
        : `${subject} invalide.`,
    );
  });

/** Database refusals of a catalogue write, in the admin's words. */
const writeError = (error: DbError): HttpError => {
  switch (error.code) {
    case '23505':
      return conflict('Cet identifiant existe déjà.');
    case '23503':
      return badRequest('Titre ou implant inconnu.');
    case '23514':
    case '22003':
      return badRequest(`Valeur refusée par la base : ${error.message}`);
    default:
      return toInternalError(error);
  }
};

const ADMIN = { tags: ['admin'] };

/**
 * Admins edit the game catalogue (items, kits, race values): the public
 * catalogue routes read the result. Reads here skip every cache.
 */
export const catalogAdminRoutes = (
  { catalog, catalogAdmin }: CatalogAdminDeps,
  { requireUser }: Auth,
) => {
  const readMiddlewares = middlewares(noStore, requireUser, requireAdmin);

  const listRoute = <P extends string, S extends z.ZodType>(
    path: P,
    schema: S,
  ) =>
    createRoute({
      ...ADMIN,
      method: 'get',
      path,
      middleware: readMiddlewares,
      responses: {
        200: jsonContent(z.array(schema), 'Fresh catalogue'),
        ...errorResponses(401, 403, 500),
      },
    });

  const createItemRoute = createRoute({
    ...ADMIN,
    method: 'post',
    path: '/admin/items',
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalid('Objet'),
    ),
    request: { body: jsonBody(NewItem) },
    responses: {
      201: jsonContent(Item, 'Created item'),
      ...errorResponses(400, 401, 403, 409, 500),
    },
  });

  const updateItemRoute = createRoute({
    ...ADMIN,
    method: 'put',
    path: '/admin/items/{id}',
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalid('Objet'),
    ),
    request: { params: CatalogIdParams, body: jsonBody(ItemFields) },
    responses: {
      200: jsonContent(Item, 'Updated item'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  const deleteItemRoute = createRoute({
    ...ADMIN,
    method: 'delete',
    path: '/admin/items/{id}',
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalid('Objet'),
    ),
    request: { params: CatalogIdParams },
    responses: {
      200: jsonContent(Deleted, 'Deleted, with its effects and prerequisites'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  const createKitRoute = createRoute({
    ...ADMIN,
    method: 'post',
    path: '/admin/kits',
    middleware: middlewares(noStore, requireUser, requireAdmin, invalid('Kit')),
    request: { body: jsonBody(NewKit) },
    responses: {
      201: jsonContent(Kit, 'Created kit'),
      ...errorResponses(400, 401, 403, 409, 500),
    },
  });

  const updateKitRoute = createRoute({
    ...ADMIN,
    method: 'put',
    path: '/admin/kits/{id}',
    middleware: middlewares(noStore, requireUser, requireAdmin, invalid('Kit')),
    request: { params: CatalogIdParams, body: jsonBody(KitFields) },
    responses: {
      200: jsonContent(Kit, 'Updated kit'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  const deleteKitRoute = createRoute({
    ...ADMIN,
    method: 'delete',
    path: '/admin/kits/{id}',
    middleware: middlewares(noStore, requireUser, requireAdmin, invalid('Kit')),
    request: { params: CatalogIdParams },
    responses: {
      200: jsonContent(Deleted, 'Deleted, with its effects and prerequisites'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  const updateRaceRoute = createRoute({
    ...ADMIN,
    method: 'put',
    path: '/admin/races/{type}',
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalid('Race'),
    ),
    request: { params: RaceParams, body: jsonBody(RaceFields) },
    responses: {
      200: jsonContent(Race, 'Updated race'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  return featureRouter()
    .openapi(listRoute('/admin/items', Item), async (c) =>
      c.json([...(await catalog.items())], 200),
    )
    .openapi(listRoute('/admin/kits', Kit), async (c) =>
      c.json([...(await catalog.kits())], 200),
    )
    .openapi(listRoute('/admin/races', Race), async (c) =>
      c.json([...(await catalog.races())], 200),
    )
    .openapi(createItemRoute, async (c) => {
      const created = await mapDbError(
        catalogAdmin(c.var.user).createItem(c.req.valid('json')),
        writeError,
      );
      return c.json(created, 201);
    })
    .openapi(updateItemRoute, async (c) => {
      const { id } = c.req.valid('param');
      const updated = await mapDbError(
        catalogAdmin(c.var.user).updateItem(id, c.req.valid('json')),
        writeError,
      );
      if (!updated) {
        throw notFound('Objet introuvable.');
      }
      return c.json(updated, 200);
    })
    .openapi(deleteItemRoute, async (c) => {
      const { id } = c.req.valid('param');
      if (!(await catalogAdmin(c.var.user).deleteItem(id))) {
        throw notFound('Objet introuvable.');
      }
      return c.json({ id }, 200);
    })
    .openapi(createKitRoute, async (c) => {
      const created = await mapDbError(
        catalogAdmin(c.var.user).createKit(c.req.valid('json')),
        writeError,
      );
      return c.json(created, 201);
    })
    .openapi(updateKitRoute, async (c) => {
      const { id } = c.req.valid('param');
      const updated = await mapDbError(
        catalogAdmin(c.var.user).updateKit(id, c.req.valid('json')),
        writeError,
      );
      if (!updated) {
        throw notFound('Kit introuvable.');
      }
      return c.json(updated, 200);
    })
    .openapi(deleteKitRoute, async (c) => {
      const { id } = c.req.valid('param');
      if (!(await catalogAdmin(c.var.user).deleteKit(id))) {
        throw notFound('Kit introuvable.');
      }
      return c.json({ id }, 200);
    })
    .openapi(updateRaceRoute, async (c) => {
      const { type } = c.req.valid('param');
      const updated = await mapDbError(
        catalogAdmin(c.var.user).updateRace(type, c.req.valid('json')),
        writeError,
      );
      if (!updated) {
        throw notFound('Race introuvable.');
      }
      return c.json(updated, 200);
    });
};

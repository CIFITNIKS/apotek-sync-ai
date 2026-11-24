import { Router } from "express";
import Joi from "joi";
import { authenticate, requireRoles } from "../auth/middleware.js";
import type { AuthService } from "../auth/service.js";
import { ApiError } from "../errors/api-error.js";
import { validateCart } from "./service.js";
import {
  MAX_SALE_QTY_PER_ITEM,
  type SaleCartItem,
  type SalesValidationRepository,
} from "./types.js";

interface CartInput {
  items: SaleCartItem[];
}

const cartSchema = Joi.object<CartInput>({
  items: Joi.array()
    .items(
      Joi.object<SaleCartItem>({
        medicineId: Joi.string().guid().required(),
        qty: Joi.number().integer().min(1).max(MAX_SALE_QTY_PER_ITEM).required(),
      }).unknown(false),
    )
    .min(1)
    .required(),
}).unknown(false);

export function createSalesValidationRouter(
  authService: AuthService,
  repository: SalesValidationRepository,
): Router {
  const router = Router();

  router.post(
    "/validate",
    authenticate(authService),
    requireRoles("kasir"),
    async (request, response) => {
      const { error, value } = cartSchema.validate(request.body, {
        abortEarly: false,
        convert: true,
      });

      if (error) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          "Input keranjang tidak valid",
          error.details.map((detail) => ({
            field: detail.path.join("."),
            issue: detail.message,
          })),
        );
      }

      const result = await validateCart(value.items, repository);
      response.status(200).json(result);
    },
  );

  return router;
}

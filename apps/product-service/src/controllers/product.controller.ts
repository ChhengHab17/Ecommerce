import { NotFoundError, ValidationError } from '@packages/error-handler';
import { imagekit } from '@packages/lib/imageKit';
import prisma from '@packages/lib/prisma';
import { Request, Response, NextFunction } from 'express';

export const getCategories = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const config = await prisma.site_config.findFirst();
    if (!config) {
      return res.status(404).json({ error: 'Site configuration not found' });
    }
    return res.status(200).json({
      categories: config.categories,
      subCategories: config.subCategories,
    });
  } catch (error) {
    return next(error);
  }
};

export const CreateDiscountCode = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { public_name, discountType, discountValue, discountCode } = req.body;

    const isDiscountCodeExists = await prisma.discount_codes.findUnique({
      where: {
        discountCode: discountCode,
      },
    });

    if (isDiscountCodeExists) {
      return new ValidationError('Discount code already exists');
    }

    const discountCodeData = await prisma.discount_codes.create({
      data: {
        public_name,
        discountType,
        discountValue: parseFloat(discountValue),
        discountCode,
        sellerId: req.seller?.id,
      },
    });

    return res.status(201).json({
      message: 'Discount code created successfully',
      discountCode: discountCodeData,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDiscountCodes = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const discountCodes = await prisma.discount_codes.findMany({
      where: { sellerId: req.seller?.id },
    });
    return res.status(200).json({ success: true, discountCodes });
  } catch (error) {
    return next(error);
  }
};

export const deleteDiscountCode = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const sellerId = req.seller?.id;
    const discountCode = await prisma.discount_codes.findUnique({
      where: { id },
      select: { id: true, sellerId: true },
    });
    if (!discountCode) {
      return next(new NotFoundError('Discount code not found'));
    }
    if (discountCode.sellerId !== sellerId) {
      return next(new ValidationError('You are not authorized'));
    }
    await prisma.discount_codes.delete({
      where: { id },
    });
    return res
      .status(200)
      .json({ message: 'Discount code deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

export const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { fileName } = req.body;
    const response = await imagekit.upload({
      file: fileName,
      fileName: `product-${Date.now()}.jpg`,
      folder: '/products',
    });
    return res.status(201).json({
      file_url: response.url,
      fileId: response.fileId,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { fileId } = req.body;
    const response = await imagekit.deleteFile(fileId);
    return res.status(200).json({
      message: 'Image deleted successfully',
      success: true,
      response,
    });
  } catch (error) {
    return next(error);
  }
};

const isObjectId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);

export const getProducts = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const products = await prisma.products.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json({ success: true, products });
  } catch (error) {
    return next(error);
  }
};

export const getProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const product = isObjectId(id)
      ? await prisma.products.findUnique({ where: { id } })
      : null;
    if (!product) {
      return next(new NotFoundError('Product not found'));
    }
    return res.status(200).json({ success: true, product });
  } catch (error) {
    return next(error);
  }
};

// Accepts the field names the admin create-product form sends.
export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      title,
      description,
      category,
      subCategory,
      regular_price,
      sale_price,
      stock,
      images,
    } = req.body;

    const price = Number(sale_price) || Number(regular_price);
    const stockCount = Number(stock);
    const cleanImages = Array.isArray(images)
      ? images.filter((img) => img && img.file_url && img.fileId)
      : [];

    if (!title?.trim() || !description?.trim() || !category) {
      return next(new ValidationError('Title, description and category are required'));
    }
    if (!(price > 0)) {
      return next(new ValidationError('Price must be greater than 0'));
    }
    if (!Number.isInteger(stockCount) || stockCount < 0) {
      return next(new ValidationError('Stock must be a whole number of 0 or more'));
    }
    if (cleanImages.length === 0) {
      return next(new ValidationError('At least one image is required'));
    }

    const product = await prisma.products.create({
      data: {
        name: title.trim(),
        description: description.trim(),
        price,
        category,
        subCategory: subCategory || null,
        stock: stockCount,
        images: cleanImages.map(({ file_url, fileId }) => ({ file_url, fileId })),
      },
    });
    return res.status(201).json({ success: true, product });
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const product = isObjectId(id)
      ? await prisma.products.findUnique({ where: { id }, select: { id: true } })
      : null;
    if (!product) {
      return next(new NotFoundError('Product not found'));
    }
    await prisma.products.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Product deleted' });
  } catch (error) {
    return next(error);
  }
};

// Internal: called by order-service. All items are reduced, or none are.
export const reduceStock = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { items } = req.body ?? {};
    const valid =
      Array.isArray(items) &&
      items.length > 0 &&
      items.every(
        (item) =>
          isObjectId(item?.productId) &&
          Number.isInteger(item?.quantity) &&
          item.quantity > 0,
      );
    if (!valid) {
      return next(
        new ValidationError('items must be [{ productId, quantity }] with quantity > 0'),
      );
    }

    await prisma.$transaction(async (tx) => {
      for (const { productId, quantity } of items) {
        const { count } = await tx.products.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (count === 0) {
          throw new ValidationError(`Not enough stock for product ${productId}`);
        }
      }
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
};

import mongoose from "mongoose";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { LegacyProductCollection, ProductCollection, ProductSize, ProductStatus, ProductVolume, SellableProductStatuses } from "../libs/enums/productEnum";
import { Product, ProductInquiry } from "../libs/types/product";
import { invalidInput, isRecord, numberInput, objectId } from "../libs/utils/input";
import { priceInCents } from "../libs/utils/product";
import ProductModel from "../schema/Product.model";
import ViewService from "./View.service";
import { ViewInput } from "../libs/types/view";
import { ViewGroup } from "../libs/enums/viewEnum";
import { Types } from "mongoose";


const productFields = [
  "productStatus", "productCollection", "productName", "productPrice", "productCount",
  "productSize", "productVolume", "productDesc", "productImages", "productViews",
] as const;



function inventoryCount(value: unknown): number {
  const count = numberInput(value);
  if (!Number.isSafeInteger(count) || count < 0) throw invalidInput(Message.INVALID_STOCK);
  return count;
}

// Keep the database vocabulary while accepting the existing admin form's aliases.
function normalizeProductInput(input: unknown, creating: boolean): Record<string, unknown> {
  if (!isRecord(input)) throw invalidInput();
  const result: Record<string, unknown> = {};
  for (const field of productFields) {
    if (input[field] !== undefined) result[field] = input[field];
  }
  const hasCount = Object.prototype.hasOwnProperty.call(input, "productCount");
  const hasAlias = Object.prototype.hasOwnProperty.call(input, "productLeftCount");
  if (creating && !hasCount && !hasAlias) throw invalidInput();
  if (hasCount || hasAlias) {
    const count = inventoryCount(hasCount ? input.productCount : input.productLeftCount);
    if (hasCount && hasAlias && count !== inventoryCount(input.productLeftCount)) throw invalidInput();
    result.productCount = count;
  }
  if (input.productStatus !== undefined) {
    const status = input.productStatus === "PROCESS" ? ProductStatus.PROSSESS
      : input.productStatus === "DELETE" ? ProductStatus.DELETED : input.productStatus;
    if (!Object.values(ProductStatus).some(value => value === status)) throw invalidInput();
    result.productStatus = status;
  }
  if (creating || result.productCollection !== undefined) {
    const categories = [...Object.values(ProductCollection), ...Object.values(LegacyProductCollection)];
    if (!categories.some(category => category === result.productCollection)) throw invalidInput(Message.INVALID_CATEGORY);
  }
  if (creating || result.productName !== undefined) {
    if (typeof result.productName !== "string" || !result.productName.trim() || result.productName.length > 120) throw invalidInput();
    result.productName = result.productName.trim();
  }
  if (creating || result.productPrice !== undefined) {
    result.productPrice = priceInCents(numberInput(result.productPrice)) / 100;
  }
  if (result.productSize !== undefined && !Object.values(ProductSize).some(size => size === result.productSize)) {
    throw invalidInput();
  }
  if (result.productVolume !== undefined) {
    const volume = numberInput(result.productVolume);
    if (!Object.values(ProductVolume).includes(volume)) throw invalidInput();
    result.productVolume = volume;
  }
  if (result.productDesc !== undefined && (typeof result.productDesc !== "string" || result.productDesc.length > 2000)) {
    throw invalidInput();
  }
  if (result.productImages !== undefined && (!Array.isArray(result.productImages) ||
      result.productImages.length > 5 || result.productImages.some(image => typeof image !== "string" || !image))) {
    throw invalidInput(Message.INVALID_IMAGE);
  }
  if (!Object.keys(result).length) throw invalidInput();
  return result;
}

class ProductService {
  private readonly productModel;
  private viewService;

  constructor() {
    this.productModel = ProductModel;
    this.viewService = new ViewService();
  }

  public async getProducts(inquiry: ProductInquiry, extra = 0): Promise<Product[]> {
    const match: mongoose.FilterQuery<Product> = { productStatus: { $in: SellableProductStatuses } };
    if (inquiry.productCollection) match.productCollection = inquiry.productCollection;
    if (inquiry.search) {
      const escaped = inquiry.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      match.productName = { $regex: new RegExp(escaped, "i") };
    }
    return this.productModel.aggregate<Product>([
      { $match: match },
      { $sort: { [inquiry.order]: inquiry.direction, _id: inquiry.direction } },
      { $skip: (inquiry.page - 1) * inquiry.limit },
      { $limit: inquiry.limit + extra },
    ]).exec();
  }

  public async getProduct(memberId: Types.ObjectId | null, id: unknown): Promise<Product> {
    const productId = objectId(id);
    let result = await this.productModel.findOne({
      _id: productId,
      productStatus: { $in: SellableProductStatuses },
    }).exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    // user login bolgan user bolsa;
    if (memberId) {
      //checkExistence
      const input: ViewInput = {
        memberId: memberId, viewRefId: productId, viewGroup: ViewGroup.PRODUCT
      }
      const existView = await this.viewService.checkViewExistence(input);

      if (!existView) {
        //insert view
        await this.viewService.insertMemberView(input);

        //increase viewCount
        result = await this.productModel
          .findByIdAndUpdate(
            productId, { $inc: { productViews: +1 } }, { new: true }
          ).exec();

        // update natijasi null bo‘lishini tekshirish.
        if (!result) {
          throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
        }
      }
    }

    return result;
  }


  // SSR //
  public async getBasket(ids: string[]): Promise<Product[]> {
    return this.productModel.find({
      _id: { $in: ids.map(objectId) },
      productStatus: { $in: SellableProductStatuses },
    }).exec();
  }

  public async getAllProducts(): Promise<Product[]> {
    return this.productModel.find().sort({ createdAt: -1 }).exec();
  }

  public async createNewProduct(input: unknown): Promise<Product> {
    const product = normalizeProductInput(input, true);
    try {
      return await this.productModel.create(product);
    } catch (error) {
      throw this.writeError(error);
    }
  }

  public async updateProduct(id: unknown, input: unknown): Promise<Product> {
    const productId = objectId(id);
    const product = normalizeProductInput(input, false);
    const filter: mongoose.FilterQuery<Product> = { _id: productId };
    if (isRecord(input) && input.expectedCount !== undefined && product.productCount !== undefined) {
      const expectedCount = inventoryCount(input.expectedCount);
      if (product.productCount === expectedCount) delete product.productCount;
      else filter.productCount = expectedCount;
    }
    try {
      const result = await this.productModel.findOneAndUpdate(
        filter,
        { $set: product },
        { new: true, runValidators: true },
      ).exec();
      if (!result) {
        if (filter.productCount !== undefined && await this.productModel.exists({ _id: productId })) {
          throw new Errors(HttpCode.CONFLICT, Message.STOCK_CHANGED);
        }
        throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
      }
      return result;
    } catch (error) {
      throw this.writeError(error);
    }
  }

  private writeError(error: unknown): unknown {
    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) return invalidInput();
    if (isRecord(error) && error.code === 11000) return new Errors(HttpCode.CONFLICT, Message.PRODUCT_EXISTS);
    return error;
  }

}

export default ProductService;

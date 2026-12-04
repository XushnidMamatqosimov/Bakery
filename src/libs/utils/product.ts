import { LegacyProductCollection, ProductCollection } from "../enums/productEnum";
import { Message } from "../Errors";
import { ProductInquiry, ProductSortField, productSortFields } from "../types/product";
import { invalidInput, pageInput } from "./input";

export function parseCatalogQuery(input: Record<string, unknown>): ProductInquiry {
    const order = input.order ?? "createdAt";
    if (!productSortFields.some(field => field === order)) throw invalidInput(Message.INVALID_SORT);
    const direction = input.direction ?? (order === "productPrice" ? "asc" : "desc");
    if (direction !== "asc" && direction !== "desc") throw invalidInput(Message.INVALID_SORT);

    const inquiry: ProductInquiry = { ...pageInput(input), order: order as ProductSortField, direction: direction === "asc" ? 1 : -1 };
    const { productCollection, search } = input;
    if (productCollection !== undefined && productCollection !== "") {
        const category = [...Object.values(ProductCollection), ...Object.values(LegacyProductCollection)]
            .find(value => value === productCollection);
        if (!category) throw invalidInput(Message.INVALID_CATEGORY);
        inquiry.productCollection = category;
    }
    if (search !== undefined) {
        if (typeof search !== "string" || search.length > 100) throw invalidInput();
        inquiry.search = search.trim();
    }
    return inquiry;
}

export function priceInCents(price: number): number {
    const cents = Math.round(price * 100);
    if (price < 0 || !Number.isSafeInteger(cents) || Math.abs(cents / 100 - price) > 0.000000001) {
        throw invalidInput(Message.INVALID_PRICE);
    }
    return cents;
}

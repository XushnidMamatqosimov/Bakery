export enum ProductSize{
    SMALL = "SMALL",
    NORMAL = "NORMAL",
    LARGE = "LARGE",
    SET = "SET",

}

export enum ProductVolume {
    HALF = 0.5,
    ONE = 1,
    ONE_POINT_TWO = 1.2,
    ONE_POINT_FIVE = 1.5,
    TWO = 2,
}
export enum ProductStatus{
    PAUSE = "PAUSE",
    PROSSESS = "PROSSESS",
    DELETED = "DELETED",
}
export const SellableProductStatuses = [ProductStatus.PROSSESS, "PROCESS"];

export enum ProductCollection {
    BREAD = "BREAD",
    PASTRY = "PASTRY",
    CAKE = "CAKE",
    COOKIE = "COOKIE",
    DRINK = "DRINK",
}

export enum LegacyProductCollection {
    DISH = "DISH",
    SALAD = "SALAD",
    DRINKS = "DRINKS",
    DESERT = "DESERT",
    OTHER = "OTHER",
}
export const productCategories = {
    [ProductCollection.BREAD]: "Bread",
    [ProductCollection.PASTRY]: "Pastries",
    [ProductCollection.CAKE]: "Cakes",
    [ProductCollection.COOKIE]: "Sweets",
    [ProductCollection.DRINK]: "Drinks",
};

export function productCategoryLabel(category: string): string {
    return Object.prototype.hasOwnProperty.call(productCategories, category)
        ? productCategories[category as ProductCollection]
        : "Legacy · " + category;
}

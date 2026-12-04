import "dotenv/config";
import mongoose from "mongoose";
import path from "path";
import { existsSync } from "fs";
import { ProductCollection, ProductSize, ProductStatus, ProductVolume } from "../libs/enums/productEnum";
import ProductModel from "../schema/Product.model";

const products = [
    { productName: "Sourdough Bread", productCollection: ProductCollection.BREAD, productPrice: 8.50, productCount: 25, image: "sourdough.jpg", productDesc: "A slow-fermented loaf with a crackly crust and an airy, tangy crumb." },
    { productName: "Baguette", productCollection: ProductCollection.BREAD, productPrice: 4.00, productCount: 20, image: "baguette.jpg", productDesc: "A golden French-style loaf with a crisp crust and tender center." },
    { productName: "Butter Croissant", productCollection: ProductCollection.PASTRY, productPrice: 4.50, productCount: 36, image: "croissant.jpg", productDesc: "Flaky layers of laminated dough with a rich butter finish." },
    { productName: "Cinnamon Roll", productCollection: ProductCollection.PASTRY, productPrice: 5.25, productCount: 24, image: "cinnamon-roll.jpg", productDesc: "Soft rolled dough with cinnamon sugar and a light vanilla glaze." },
    { productName: "Chocolate Cake", productCollection: ProductCollection.CAKE, productPrice: 7.50, productCount: 18, image: "chocolate-cake.jpg", productDesc: "A slice of rich chocolate sponge layered with dark chocolate ganache." },
    { productName: "Chocolate Chip Cookie", productCollection: ProductCollection.COOKIE, productPrice: 3.50, productCount: 40, image: "chocolate-cookie.jpg", productDesc: "A chewy-centered cookie with crisp edges and dark chocolate chunks." },
    { productName: "Cold Brew", productCollection: ProductCollection.DRINK, productPrice: 5.00, productCount: 30, image: "cold-brew.jpg", productVolume: ProductVolume.HALF, productDesc: "Slow-steeped black coffee served chilled." },
];

async function seed() {
    if (!process.env.MONGO_URL) throw new Error("MONGO_URL is required.");
    await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 5000 });
    try {
        await ProductModel.init();
        let inserted = 0;
        for (const { image, ...product } of products) {
            const identity = {
                productName: product.productName,
                productSize: ProductSize.NORMAL,
                productVolume: product.productVolume ?? ProductVolume.ONE,
            };
            const imagePath = "img/bakery/" + image;
            const productImages = existsSync(path.join(__dirname, "..", "public", imagePath)) ? [imagePath] : [];
            const now = new Date();
            const result = await ProductModel.updateOne(identity, {
                $setOnInsert: { ...product, ...identity, productStatus: ProductStatus.PROSSESS, productImages, createdAt: now, updatedAt: now },
            }, { upsert: true, timestamps: false, runValidators: true });
            inserted += result.upsertedCount;
        }
        console.log("Bakery demo products inserted:", inserted);
    } finally {
        await mongoose.disconnect();
    }
}

seed().catch(() => {
    console.error("Bakery seed failed. Check MONGO_URL and database access.");
    process.exitCode = 1;
});

import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { AdminRequest, UserRequest } from "../libs/types/member";
import ProductService from "../model/Product.service";
import { productCategories, productCategoryLabel, ProductSize, ProductVolume, SellableProductStatuses } from "../libs/enums/productEnum";
import { invalidInput, isObjectId, objectId } from "../libs/utils/input";
import { parseCatalogQuery } from "../libs/utils/product";
import { discardUploads, imageUrl } from "../libs/utils/uploader";

const productService = new ProductService();
const sortOptions = [
    { order: "createdAt", direction: "desc", label: "Newest first" },
    { order: "productPrice", direction: "asc", label: "Price · low to high" },
    { order: "productPrice", direction: "desc", label: "Price · high to low" },
    { order: "productViews", direction: "desc", label: "Most viewed" },
];

function respondToError(res: Response, error: unknown, back?: string) {
    const problem = error instanceof Errors ? error : Errors.standard;
    if (back) res.status(problem.code).render("error", { title: "Request failed", message: problem.message, back });
    else res.status(problem.code).json(problem);
}

async function getProducts(req: Request, res: Response) {
    try {
        const products = await productService.getProducts(parseCatalogQuery(req.query));
        if (!products.length) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
        res.json({ products });
    } catch (error) {
        respondToError(res, error);
    }
}

async function getCatalog(req: Request, res: Response) {
    try {
        const sort = typeof req.query.sort === "string"
            ? sortOptions.find(option => option.order + ":" + option.direction === req.query.sort)
            : undefined;
        if (req.query.sort !== undefined && !sort) throw invalidInput(Message.INVALID_SORT);
        const query = parseCatalogQuery(sort ? { ...req.query, order: sort.order, direction: sort.direction } : req.query);
        const products = await productService.getProducts(query, 1);
        const pagination = (page: number) => {
            const params = new URLSearchParams({ page: String(page), sort: query.order + ":" + (query.direction === 1 ? "asc" : "desc") });
            if (query.productCollection) params.set("productCollection", query.productCollection);
            if (query.search) params.set("search", query.search);
            if (query.limit !== 12) params.set("limit", String(query.limit));
            return "/catalog?" + params.toString() + "#catalog";
        };
        res.render("store/catalog", {
            title: "Bakery catalog", products: products.slice(0, query.limit), hasNext: products.length > query.limit,
            productCategories, productCategoryLabel, imageUrl, sortOptions, query, pagination,
            isHome: req.path === "/",
        });
    } catch (error) {
        respondToError(res, error, "/catalog");
    }
}

async function getProduct(req: UserRequest, res: Response) {
    try {
        const result = await productService.getProduct(req.member ? objectId(req.member._id) : null, req.params.productId);
        res.json({ result });
    } catch (error) {
        respondToError(res, error);
    }
}

async function getProductPage(req: UserRequest, res: Response) {
    try {
        const product = await productService.getProduct(req.member ? objectId(req.member._id) : null, req.params.productId);
        res.render("store/product", { title: product.productName, product, productCategoryLabel, imageUrl });
    } catch (error) {
        respondToError(res, error, "/catalog");
    }
}

async function getBasketProducts(req: Request, res: Response) {
    try {
        const rawIds = req.query.ids;
        if (rawIds !== undefined && typeof rawIds !== "string") throw invalidInput(Message.INVALID_ID);
        const ids = rawIds ? rawIds.split(",") : [];
        if (ids.length > 100 || !ids.every(isObjectId)) throw invalidInput(Message.INVALID_ID);
        res.json({ products: ids.length ? await productService.getBasket(ids) : [] });
    } catch (error) {
        respondToError(res, error);
    }
}

async function getAllProducts(_req: Request, res: Response) {
    try {
        const data = await productService.getAllProducts();
        res.render("products", { data, productCategories, productCategoryLabel, ProductSize, ProductVolume, SellableProductStatuses, imageUrl });
    } catch (error) {
        respondToError(res, error, "/admin");
    }
}

async function createNewProduct(req: AdminRequest, res: Response) {
    const html = req.accepts(["html", "json"]) === "html";
    try {
        const images = Array.isArray(req.files) ? req.files.map(file => file.path) : [];
        const data = await productService.createNewProduct(images?.length ? { ...req.body, productImages: images } : req.body);
        if (html) res.redirect(303, "/admin/product/all");
        else res.status(HttpCode.CREATED).json({ data });
    } catch (error) {
        await discardUploads(req);
        respondToError(res, error, html ? "/admin/product/all" : undefined);
    }
}

async function updateProduct(req: AdminRequest, res: Response) {
    const html = req.is?.("multipart/form-data") && req.accepts(["html", "json"]) === "html";
    try {
        const files = Array.isArray(req.files) ? req.files.map(file => file.path) : [];
        const input = files?.length ? { ...req.body, productImages: files }
            : req.body?.removeImages === "true" && html ? { ...req.body, productImages: [] } : req.body;
        const data = await productService.updateProduct(req.params.id, input);
        if (html) res.redirect(303, "/admin/product/all");
        else res.json({ data });
    } catch (error) {
        await discardUploads(req);
        respondToError(res, error, html ? "/admin/product/all" : undefined);
    }
}

export default {
    getProducts, getProduct, getCatalog, getProductPage, getBasketProducts,
    getAllProducts, createNewProduct, updateProduct,
};

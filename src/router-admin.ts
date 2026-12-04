import express from "express";
import admin from "./controller/restaurant.controller";
import product from "./controller/product.controller";
import order from "./controller/order.controller";
import makeUploader, { checkedUpload } from "./libs/utils/uploader";

const routerAdmin = express.Router();
const productImages = checkedUpload(makeUploader("products").array("productImages", 5));

routerAdmin.get("/", admin.goHome);
routerAdmin.route("/login").get(admin.goLogin).post(admin.processLogin);
routerAdmin.route("/signup").get(admin.goSignUp).post(
    checkedUpload(makeUploader("members").single("memberImage")), admin.processSignup,
);
routerAdmin.get("/logout", admin.goLogout);
routerAdmin.get("/check-me", admin.checkAuthSession);

routerAdmin.get("/product/all", admin.verifyRestaurant, product.getAllProducts);
routerAdmin.post("/product/create", admin.verifyRestaurant, productImages, product.createNewProduct);
routerAdmin.post("/product/:id", admin.verifyRestaurant, productImages, product.updateProduct);
routerAdmin.get("/user/all", admin.verifyRestaurant, admin.getUsers);
routerAdmin.post("/user/edit", admin.verifyRestaurant, admin.updateUser);
routerAdmin.get("/order/all", admin.verifyRestaurant, order.getAdminOrders);
routerAdmin.post("/order/update", admin.verifyRestaurant, order.updateAdminOrder);

export default routerAdmin;

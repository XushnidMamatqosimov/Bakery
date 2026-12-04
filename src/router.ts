import express from "express";
import { DELIVERY } from "./libs/config";
import memberController from "./controller/memeber.controller";
import uploader, { checkedUpload } from "./libs/utils/uploader";
import productController from "./controller/product.controller";
import orderController from "./controller/order.controller";
import { orderStatusLabels, orderTransitions } from "./libs/enums/orderEnum";

const router = express.Router();

router.get(["/", "/catalog"], productController.getCatalog);
router.get("/catalog/:productId", memberController.retrieveAuth, productController.getProductPage);
router.get("/basket", (_req, res) => res.render("store/basket", { title: "Your basket", delivery: DELIVERY }));
router.get("/account", (_req, res) => res.render("store/account", { title: "Your account" }));
router.get("/orders", (_req, res) => res.render("store/orders", { title: "Your orders", orderStatusLabels, orderTransitions }));

router.get(["/member/bakery", "/member/restaurant"], memberController.getBakery);
router.post("/member/login", memberController.login);
router.post("/member/signup", memberController.signup);
router.post("/member/logout", memberController.logout);
router.get("/member/detail", memberController.verifyAuth, memberController.getMemberDetails);
router.post("/member/update", memberController.verifyAuth, checkedUpload(uploader("members").single("memberImage")), memberController.updateMember);
router.get("/member/top-users", memberController.getTopUsers);

router.get("/product/all", productController.getProducts);
router.get("/product/basket", productController.getBasketProducts);
router.get("/product/:productId", memberController.retrieveAuth, productController.getProduct);

router.post("/order/create", memberController.verifyAuth, orderController.createOrder);
router.get("/order/getAll", memberController.verifyAuth, orderController.getMyOrders);
router.post("/order/update", memberController.verifyAuth, orderController.updateOrder);

export default router;

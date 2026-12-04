import mongoose, { ClientSession, PipelineStage } from "mongoose";
import { DELIVERY } from "../libs/config";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { OrderStatus, orderTransitions } from "../libs/enums/orderEnum";
import { SellableProductStatuses } from "../libs/enums/productEnum";
import { Member } from "../libs/types/member";
import { Order, OrderInquiry } from "../libs/types/order";
import { invalidInput, isRecord, objectId } from "../libs/utils/input";
import { priceInCents } from "../libs/utils/product";
import OrderModel from "../schema/Order.model";
import OrderItemModel from "../schema/OrderItem.model";
import ProductModel from "../schema/Product.model";
import MemberService from "./Member.service";

class OrderService {
    private readonly memberService = new MemberService();

    public async createOrder(member: Member, input: unknown): Promise<Order> {
        const memberId = objectId(member._id);
        if (!Array.isArray(input) || !input.length) throw invalidInput(Message.EMPTY_CART);
        if (input.length > 100) throw invalidInput();

        const quantities = new Map<string, number>();
        for (const item of input) {
            if (!isRecord(item)) throw invalidInput();
            const id = objectId(item.productId).toHexString();
            const quantity = item.itemQuantity;
            if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1) {
                throw invalidInput(Message.INVALID_QUANTITY);
            }
            const total = quantity + (quantities.get(id) ?? 0);
            if (!Number.isSafeInteger(total)) throw invalidInput(Message.INVALID_QUANTITY);
            quantities.set(id, total);
        }

        return this.runTransaction(async session => {
            let subtotal = 0;
            const items = [];
            // A stable order for stock updates reduces conflicts between overlapping baskets.
            for (const [id, itemQuantity] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
                const productId = objectId(id);
                const product = await ProductModel.findOneAndUpdate(
                    {
                        _id: productId,
                        productStatus: { $in: SellableProductStatuses },
                        productCount: { $gte: itemQuantity },
                    },
                    { $inc: { productCount: -itemQuantity } },
                    { session },
                ).exec();
                if (!product) {
                    const existing = await ProductModel.findById(productId).session(session).exec();
                    if (!existing) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
                    const message = SellableProductStatuses.includes(existing.productStatus)
                        ? Message.INSUFFICIENT_STOCK : Message.PRODUCT_UNAVAILABLE;
                    throw new Errors(HttpCode.CONFLICT, message);
                }
                const cents = priceInCents(product.productPrice);
                subtotal += cents * itemQuantity;
                if (!Number.isSafeInteger(subtotal + DELIVERY.feeCents)) throw invalidInput(Message.INVALID_QUANTITY);
                items.push({ productId, itemQuantity, itemPrice: cents / 100 });
            }
            const delivery = subtotal < DELIVERY.freeFromCents ? DELIVERY.feeCents : 0;
            const order = await new OrderModel({
                memberId,
                orderTotal: (subtotal + delivery) / 100,
                orderDelivery: delivery / 100,
                stockReserved: true,
                pointsAwarded: false,
            }).save({ session });
            await OrderItemModel.insertMany(items.map(item => ({ ...item, orderId: order._id })), { session });
            return this.publicOrder(order);
        });
    }

    public getMyOrders(member: Member, inquiry: OrderInquiry): Promise<Order[]> {
        return this.listOrders(inquiry, member);
    }

    public async listOrders(inquiry: OrderInquiry, member?: Member, extra = 0): Promise<Order[]> {
        const match: PipelineStage.Match["$match"] = {};
        if (member) match.memberId = objectId(member._id);
        if (inquiry.orderStatus) match.orderStatus = inquiry.orderStatus;
        return OrderModel.aggregate<Order>([
            { $match: match },
            { $sort: { updatedAt: -1, _id: -1 } },
            { $skip: (inquiry.page - 1) * inquiry.limit },
            { $limit: inquiry.limit + extra },
            {
                $lookup: {
                    from: OrderItemModel.collection.name,
                    localField: "_id",
                    foreignField: "orderId",
                    as: "orderItems",
                },
            },
            {
                $lookup: {
                    from: ProductModel.collection.name,
                    localField: "orderItems.productId",
                    foreignField: "_id",
                    as: "productData",
                },
            },
            { $unset: ["stockReserved", "pointsAwarded"] },
        ]).exec();
    }

    public async updateOrder(member: Member | undefined, input: unknown): Promise<Order> {
        if (!isRecord(input)) throw invalidInput();
        const orderId = objectId(input.orderId);
        const nextStatus = Object.values(OrderStatus).find(status => status === input.orderStatus);
        if (!nextStatus) throw invalidInput(Message.INVALID_ORDER_STATUS);
        const filter = member ? { _id: orderId, memberId: objectId(member._id) } : { _id: orderId };

        return this.runTransaction(async session => {
            const order = await OrderModel.findOne(filter).select("+stockReserved +pointsAwarded").session(session).exec();
            if (!order) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
            const current = order.orderStatus as OrderStatus;
            if (nextStatus === current) return this.publicOrder(order);
            if (!orderTransitions[current]?.includes(nextStatus)) {
                throw new Errors(HttpCode.CONFLICT, Message.INVALID_TRANSITION);
            }
            if (nextStatus === OrderStatus.DELETE && order.stockReserved) {
                const items = await OrderItemModel.find({ orderId }).session(session).exec();
                for (const item of items) {
                    await ProductModel.updateOne(
                        { _id: item.productId },
                        { $inc: { productCount: item.itemQuantity } },
                        { session },
                    ).exec();
                }
                order.stockReserved = false;
            }
            if (nextStatus === OrderStatus.PROCESS && !order.pointsAwarded) {
                await this.memberService.addUserPoint(order.memberId, 1, session);
                order.pointsAwarded = true;
            } else if (current === OrderStatus.PROCESS && order.pointsAwarded === undefined) {
                order.pointsAwarded = true;
            }
            order.orderStatus = nextStatus;
            await order.save({ session });
            return this.publicOrder(order);
        });
    }

    private async runTransaction(write: (session: ClientSession) => Promise<Order>): Promise<Order> {
        let result: Order | undefined;
        // The MongoDB driver bundled with Mongoose 6 resolves with the commit response.
        await mongoose.connection.transaction(async session => {
            result = await write(session);
        });
        if (!result) throw new Errors(HttpCode.INTERNAL_SERVER_ERROR, Message.SOMETHING_WENT_WRONG);
        return result;
    }

    private publicOrder(order: InstanceType<typeof OrderModel>): Order {
        const { stockReserved, pointsAwarded, ...result } = order.toObject();
        return result as Order;
    }
}

export default OrderService;

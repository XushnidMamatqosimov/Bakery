import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { UserRequest } from "../libs/types/member";
import OrderService from "../model/Order.service";
import { orderStatusLabels, OrderStatus, orderTransitions } from "../libs/enums/orderEnum";
import { invalidInput, pageInput } from "../libs/utils/input";

const orderService = new OrderService();

function inquiry(query: Request["query"]) {
    const orderStatus = Object.values(OrderStatus).find(status => status === query.orderStatus);
    if (query.orderStatus && !orderStatus) throw invalidInput(Message.INVALID_ORDER_STATUS);
    return { ...pageInput(query), orderStatus };
}

function respondToError(res: Response, error: unknown) {
    const problem = error instanceof Errors ? error : Errors.standard;
    res.status(problem.code).json(problem);
}

async function createOrder(req: UserRequest, res: Response) {
    try {
        if (!req.member) throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
        const order = await orderService.createOrder(req.member, req.body);
        res.status(HttpCode.CREATED).json({ order });
    } catch (error) {
        respondToError(res, error);
    }
}

async function getMyOrders(req: UserRequest, res: Response) {
    try {
        if (!req.member) throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
        const ordersList = await orderService.getMyOrders(req.member, inquiry(req.query));
        res.json({ ordersList });
    } catch (error) {
        respondToError(res, error);
    }
}

async function updateOrder(req: UserRequest, res: Response) {
    try {
        if (!req.member) throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
        const updatedOrder = await orderService.updateOrder(req.member, req.body);
        res.json({ updatedOrder });
    } catch (error) {
        respondToError(res, error);
    }
}

async function getAdminOrders(req: Request, res: Response) {
    try {
        const filters = inquiry(req.query);
        const orders = await orderService.listOrders(filters, undefined, 1);
        res.render("admin-orders", {
            orders: orders.slice(0, filters.limit),
            filters, hasNext: orders.length > filters.limit, orderStatusLabels, orderTransitions,
        });
    } catch (error) {
        respondToError(res, error);
    }
}

async function updateAdminOrder(req: Request, res: Response) {
    try {
        const updatedOrder = await orderService.updateOrder(undefined, req.body);
        res.json({ updatedOrder });
    } catch (error) {
        respondToError(res, error);
    }
}

export default { createOrder, getMyOrders, updateOrder, getAdminOrders, updateAdminOrder };

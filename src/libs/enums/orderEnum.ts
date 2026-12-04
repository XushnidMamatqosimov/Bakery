export enum OrderStatus {
    PAUSE = "PAUSE",
    PROCESS = "PROCESS",
    FINISH = "FINISH",
    DELETE = "DELETE",
}

export const orderStatusLabels: Record<OrderStatus, string> = {
    [OrderStatus.PAUSE]: "Pending",
    [OrderStatus.PROCESS]: "In progress",
    [OrderStatus.FINISH]: "Completed",
    [OrderStatus.DELETE]: "Cancelled",
};

export const orderTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
    [OrderStatus.PAUSE]: [OrderStatus.PROCESS, OrderStatus.DELETE],
    [OrderStatus.PROCESS]: [OrderStatus.PAUSE, OrderStatus.FINISH, OrderStatus.DELETE],
    [OrderStatus.FINISH]: [],
    [OrderStatus.DELETE]: [],
};

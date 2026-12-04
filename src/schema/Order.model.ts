import mongoose,  {Schema} from "mongoose";
import { OrderStatus } from "../libs/enums/orderEnum";

const orderSchema = new Schema(
    {
        orderTotal: {
            type: Number,
            required: true,
        },

        orderDelivery: {
            type: Number,
            required: true,
        },

        orderStatus: {
            type: String,
            enum: OrderStatus,
            default: OrderStatus.PAUSE,
        },

        // Legacy orders predate inventory tracking and have no reservation to release.
        stockReserved: { type: Boolean, select: false },
        pointsAwarded: { type: Boolean, select: false },
        memberId: {
            type: Schema.Types.ObjectId,
            required: true,
            ref: "Member",
        },
    },
    {timestamps: true}
);

export default mongoose.model("Order", orderSchema);
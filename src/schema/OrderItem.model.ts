import mongoose, { Schema } from "mongoose";

const orderItemSchema = new Schema(
    {
        itemQuantity: {
            type: Number,
            min: 1,
            validate: Number.isSafeInteger,
            required: true,
        },

        itemPrice: {
            type: Number,
            required: true,
        },

        orderId: {
            type: Schema.Types.ObjectId,
            ref: "Order",
        },

        productId: {
            type: Schema.Types.ObjectId,
            ref: "Product"
        },
    }, 
    {timestamps: true, collection: "oderItems"}
);

export default mongoose.model("OrderItem", orderItemSchema);
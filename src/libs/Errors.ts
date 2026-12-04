export enum HttpCode{
    OK = 200,
    CREATED = 201,
    NOT_MODIFIED = 304,
    BAD_REQUEST = 400,
    UNAUTHORIZED = 401,
    FORBIDDIN = 403,
    NOT_FOUND = 404,
    CONFLICT = 409,
    INTERNAL_SERVER_ERROR = 500,

}

export enum Message {
    SOMETHING_WENT_WRONG = "Something went wrong!",
    NO_DATA_FOUND = "The requested record could not be found.",
    CREATE_FAILED = "Could not create this record.",
    UPDATE_FAILED = "Could not update this record.",
    INVALID_INPUT = "Please check the submitted fields.",
    INVALID_ID = "Invalid identifier.",
    INVALID_PAGE = "Page must be positive and page size must be between 1 and 100.",
    INVALID_SORT = "Choose a valid catalog sort.",
    INVALID_CATEGORY = "Choose a valid bakery category.",
    INVALID_PRICE = "Enter a valid nonnegative price with up to two decimal places.",
    STOCK_CHANGED = "Stock changed while you were editing. Reload the product and try again.",
    INVALID_STOCK = "Stock must be a nonnegative whole number.",
    INVALID_QUANTITY = "Order quantities must be positive whole numbers.",
    EMPTY_CART = "Add at least one product to your basket.",
    PRODUCT_UNAVAILABLE = "A product in your basket is no longer for sale.",
    INSUFFICIENT_STOCK = "There is not enough stock for a product in your basket.",
    INVALID_ORDER_STATUS = "Choose a valid order status.",
    INVALID_TRANSITION = "This order cannot move to the requested status.",
    INVALID_IMAGE = "Choose a JPEG, PNG or WebP image.",
    IMAGE_LIMIT = "Upload up to five images, each at most 5 MB.",
    PRODUCT_EXISTS = "A product with this name, size and volume already exists.",

    NO_MEMBER_NICK = "No account was found for this username.",
    TOKEN_CREATION_FAILED = "Token creation failed",
    USED_MEMBER_NIKC ="Used NickName",
    BLOCKED_USER = "This bakery account is blocked.",
    USED_NICK_PHONE = "This phone number or username is already registered.",
    WRONG_PASSWORD = "Password is wrong",
    NOT_AUTHENTICATED = "You are not authenticated, Please login first",
}

class Errors extends Error{
    public code: HttpCode;
    public message: Message;

    static standard ={
        code: HttpCode.INTERNAL_SERVER_ERROR,
        message: Message.SOMETHING_WENT_WRONG
    };

    constructor(statusCode: HttpCode, statusMessage: Message){
        super();
        this.code = statusCode;
        this.message = statusMessage;
    };
}

export default Errors;

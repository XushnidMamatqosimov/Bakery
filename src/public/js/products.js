console.log("Products frontend javascript file");

$(function () {     // document-ready
    $(".product-collection").on("change", () => {
        const selectedValue = $(".product-collection").val();
        if (selectedValue === "DRINK" || selectedValue === "DRINKS") {
            $("#product-collection").hide();
            $("#product-volume").show();
        } else {
            $("#product-volume").hide()
            $("#product-collection").show();
        }
    });

    $("#process-btn").on("click", () => {    // create button bosilsa ochil
        $(".dish-container").slideToggle(500);
        $("#process-btn").css("display", "none");
    });
    $("#cancel-btn").on("click", () => {    // cancel button bosilsa yopil
        $(".dish-container").slideToggle(100);
        $("#process-btn").css("display", "flex");
    });

    $(".dishes-table .new-product-status").on("change", async function (e) {
        const id = e.target.id;
        const productStatus = $(`#${id}.new-product-status`).val();
        console.log("id", id);
        console.log("productStatus", productStatus);
        try {
            const response = await axios.post(`/admin/product/${id}`, { productStatus: productStatus });
            console.log("response: ", response);
            const result = response.data;
            if (result.data) {
                console.log("Product Updated");
                $(".new-product-status").blur();
            } else alert("Product Update failed");
        } catch (err) {
            console.log(err);
            alert("Product update failed");
        }
    });
});



function validationForm() {
    const productName = $(".product-name").val();
    const productPrice = $(".product-price").val();
    const productLeftCount = $(".product-left-count").val();
    const productCollection = $(".product-collection").val();
    const productDesc = $(".product-desc").val();
    const productStatus = $(".product-status").val();

    if (productName === "" ||
        productPrice === "" ||
        productLeftCount === "" ||
        productCollection === "" ||
        productDesc === "" ||
        productStatus === ""
    ) {
        alert("Please insert all required fields!");
        return false;
    }
    return true;
}

function previewFileHandler(input, order) {
    const file = input.files[0];
    if (!file) return;
    const fileType = file.type;
    const validImageType = ["image/jpeg", "image/png", "image/webp"];
    if (!validImageType.includes(fileType)) {
        alert("Please choose a JPEG, PNG or WebP image");
    } else {
        if (file) {
            const reader = new FileReader();
            reader.onload = function () {
                $(`#image-section-${order}`).attr("src", reader.result);
            };
            reader.readAsDataURL(file);
        }
    }
}

document.querySelectorAll('[data-image-input]').forEach(input => {
    input.addEventListener('change', () => {
        const preview = input.closest('form').querySelector('[data-image-preview]');
        preview.replaceChildren();
        input.setCustomValidity('');
        const files = Array.from(input.files);
        if (files.length > 5 || files.some(file => file.size > 5 * 1024 * 1024)) {
            input.setCustomValidity('Choose up to five images, each at most 5 MB.');
        } else if (files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
            input.setCustomValidity('Choose JPEG, PNG or WebP images.');
        }
        if (!input.reportValidity()) return;
        for (const file of files) {
            const image = document.createElement('img');
            image.alt = 'New product image';
            image.className = 'img-thumbnail mr-2 mb-2';
            image.width = 80;
            const url = URL.createObjectURL(file);
            image.onload = image.onerror = () => URL.revokeObjectURL(url);
            image.src = url;
            preview.append(image);
        }
    });
});

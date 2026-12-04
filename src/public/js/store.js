(() => {
    const basketKey = 'burak-bakery-basket';
    const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    const pageFeedback = document.querySelector('[data-page-feedback]');
    const toast = document.querySelector('[data-toast]');
    let toastTimer;

    function readBasket() {
        try {
            const stored = JSON.parse(localStorage.getItem(basketKey));
            if (!Array.isArray(stored)) return [];
            return stored.filter(item => typeof item?.productId === 'string' && /^[a-f0-9]{24}$/i.test(item.productId) &&
                Number.isSafeInteger(item?.itemQuantity) && item.itemQuantity > 0).slice(0, 100);
        } catch {
            return [];
        }
    }

    let basket = readBasket();

    function updateBasketCount() {
        const count = basket.reduce((total, item) => total + item.itemQuantity, 0);
        document.querySelectorAll('[data-basket-count]').forEach(node => { node.textContent = count; });
    }

    function saveBasket() {
        localStorage.setItem(basketKey, JSON.stringify(basket));
        updateBasketCount();
    }

    function notify(message) {
        if (!toast) return;
        window.clearTimeout(toastTimer);
        toast.textContent = message;
        toast.hidden = false;
        toastTimer = window.setTimeout(() => { toast.hidden = true; }, 2600);
    }

    async function api(url, body) {
        const options = { headers: { Accept: 'application/json' }, credentials: 'same-origin' };
        if (body !== undefined) {
            options.method = 'POST';
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }
        const response = await fetch(url, options);
        const payload = await response.json();
        if (!response.ok) {
            const error = new Error(payload.message || 'Please try again.');
            error.status = response.status;
            throw error;
        }
        return payload;
    }

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function safeImage(image) {
        if (typeof image !== 'string') return '/img/upload.svg';
        const normalized = image.replace(/\\/g, '/').replace(/^\//, '');
        if (/^(?:uploads\/(?:products|members?)|img\/bakery)\/[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp|gif)$/i.test(normalized)) {
            return '/' + normalized;
        }
        return '/img/upload.svg';
    }

    function imageFallback(image) {
        if (!image || image.getAttribute('src') === '/img/upload.svg') return;
        image.src = '/img/upload.svg';
    }

    document.addEventListener('error', event => {
        if (event.target instanceof HTMLImageElement && event.target.hasAttribute('data-fallback')) imageFallback(event.target);
    }, true);
    document.querySelectorAll('img[data-fallback]').forEach(image => {
        if (image.complete && image.naturalWidth === 0) imageFallback(image);
    });

    document.querySelectorAll('[data-add]').forEach(button => {
        button.addEventListener('click', () => {
            const existing = basket.find(item => item.productId === button.dataset.add);
            const quantity = (existing?.itemQuantity ?? 0) + 1;
            if (quantity > Number(button.dataset.stock)) return notify('Your basket already has all available stock.');
            if (!existing && basket.length >= 100) return notify('Your basket can contain up to 100 different products.');
            try {
                if (existing) existing.itemQuantity = quantity;
                else basket.push({ productId: button.dataset.add, itemQuantity: quantity });
                saveBasket();
                notify('Added to your basket.');
            } catch {
                basket = readBasket();
                notify('Your browser could not save the basket.');
            }
        });
    });

    document.querySelectorAll('[data-gallery-image]').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('[data-gallery-image]').forEach(option => {
                option.setAttribute('aria-pressed', String(option === button));
            });
            document.getElementById('product-image').src = button.dataset.galleryImage;
        });
    });

    async function renderBasket() {
        const list = document.querySelector('[data-basket-items]');
        const summary = document.querySelector('[data-basket-summary]');
        const checkout = document.querySelector('[data-checkout]');
        const products = new Map();
        const { freeFrom, deliveryFee } = list.parentElement.dataset;

        function draw() {
            list.replaceChildren();
            summary.hidden = !basket.length;
            pageFeedback.textContent = basket.length ? '' : 'Your basket is empty.';
            let cents = 0;
            let available = true;
            for (const item of basket) {
                const product = products.get(item.productId);
                const row = element('li', undefined, 'panel basket-item');
                const image = element('img');
                image.src = safeImage(product?.productImages?.[0]);
                image.alt = '';
                image.setAttribute('data-fallback', '');
                const info = element('div');
                if (product) {
                    const link = element('a', product.productName, 'basket-item-name');
                    link.href = '/catalog/' + item.productId;
                    info.append(link, element('p', money.format(product.productPrice), 'muted'));
                } else {
                    info.append(element('strong', 'Unavailable product'));
                }
                const stock = product?.productCount ?? 0;
                if (!stock || item.itemQuantity > stock) {
                    available = false;
                    info.append(element('p', stock ? 'Only ' + stock + ' available.' : 'Remove this item to continue.', 'warning'));
                }
                const controls = element('div', undefined, 'basket-controls');
                if (stock) {
                    const label = element('label', 'Quantity');
                    const quantity = element('input');
                    quantity.type = 'number';
                    quantity.min = 1;
                    quantity.max = stock;
                    quantity.value = item.itemQuantity;
                    quantity.addEventListener('change', () => {
                        if (!quantity.reportValidity() || !Number.isSafeInteger(quantity.valueAsNumber)) return;
                        item.itemQuantity = quantity.valueAsNumber;
                        saveBasket();
                        draw();
                    });
                    label.append(quantity);
                    controls.append(label);
                }
                const remove = element('button', 'Remove', 'text-button');
                remove.type = 'button';
                remove.addEventListener('click', () => {
                    basket = basket.filter(entry => entry !== item);
                    saveBasket();
                    draw();
                });
                controls.append(remove);
                row.append(image, info, controls);
                list.append(row);
                if (product) cents += Math.round(product.productPrice * 100) * item.itemQuantity;
            }
            const delivery = cents < Number(freeFrom) && basket.length ? Number(deliveryFee) : 0;
            document.querySelector('[data-subtotal]').textContent = money.format(cents / 100);
            document.querySelector('[data-delivery]').textContent = delivery ? money.format(delivery / 100) : 'Free';
            document.querySelector('[data-total]').textContent = money.format((cents + delivery) / 100);
            checkout.disabled = !basket.length || !available;
        }

        async function refreshProducts() {
            if (basket.length) {
                const { products: current } = await api('/product/basket?ids=' + encodeURIComponent(basket.map(item => item.productId).join(',')));
                products.clear();
                current.forEach(product => products.set(product._id, product));
            }
            draw();
        }

        checkout.addEventListener('click', async () => {
            checkout.disabled = true;
            pageFeedback.textContent = 'Placing your order…';
            try {
                const { order } = await api('/order/create', basket);
                basket = [];
                try { saveBasket(); } catch { updateBasketCount(); }
                location.assign('/orders?placed=' + encodeURIComponent(order._id));
            } catch (error) {
                if (error.status === 401) {
                    location.assign('/account?next=basket');
                    return;
                }
                if ([404, 409].includes(error.status)) {
                    try { await refreshProducts(); } catch { checkout.disabled = false; }
                } else {
                    checkout.disabled = false;
                }
                pageFeedback.textContent = error.message;
            }
        });

        await refreshProducts();
    }

    async function renderAccount() {
        const forms = document.querySelector('[data-account-forms]');
        const memberPanel = document.querySelector('[data-account-member]');
        const next = new URLSearchParams(location.search).get('next');

        function showMember(member) {
            forms.hidden = Boolean(member);
            memberPanel.hidden = !member;
            pageFeedback.textContent = '';
            if (member) document.querySelector('[data-member-name]').textContent = member.memberNick;
        }

        forms.addEventListener('submit', async event => {
            event.preventDefault();
            const form = event.target;
            const button = form.querySelector('button[type="submit"]');
            button.disabled = true;
            try {
                await api('/member/' + form.dataset.auth, Object.fromEntries(new FormData(form)));
                form.reset();
                const member = await api('/member/detail');
                if (next === 'basket' || next === 'orders') location.assign('/' + next);
                else showMember(member);
            } catch (error) {
                pageFeedback.textContent = error.message;
            } finally {
                button.disabled = false;
            }
        });

        document.querySelector('[data-logout]').addEventListener('click', async () => {
            try {
                await api('/member/logout', {});
                showMember(null);
            } catch (error) {
                pageFeedback.textContent = error.message;
            }
        });

        try {
            showMember(await api('/member/detail'));
        } catch (error) {
            showMember(null);
            if (error.status !== 401) pageFeedback.textContent = error.message;
        }
    }

    async function renderOrders() {
        const list = document.querySelector('[data-order-list]');
        const filter = document.querySelector('[data-order-filter]');
        const pagination = document.querySelector('[data-order-pagination]');
        const [previous, next] = pagination.querySelectorAll('button');
        const template = document.querySelector('#order-card');
        const { labels, transitions } = JSON.parse(document.querySelector('#order-transitions').textContent);
        const pageSize = 10;
        let page = 1;
        let requestNumber = 0;
        let placed = new URLSearchParams(location.search).get('placed');

        function orderCard(order) {
            const card = template.content.cloneNode(true);
            card.querySelector('h2').textContent = 'Order ' + order._id.slice(-8).toUpperCase();
            card.querySelector('[data-order-status]').textContent = labels[order.orderStatus] ?? order.orderStatus;
            const date = card.querySelector('time');
            date.dateTime = order.createdAt;
            date.textContent = new Date(order.createdAt).toLocaleDateString();
            const products = new Map(order.productData.map(product => [product._id, product]));
            for (const item of order.orderItems) {
                const name = products.get(item.productId)?.productName ?? 'Product';
                card.querySelector('ul').append(element('li', item.itemQuantity + ' × ' + name + ' · ' + money.format(item.itemPrice) + ' each'));
            }
            card.querySelector('[data-order-total]').textContent = 'Total ' + money.format(order.orderTotal) + ' · Delivery ' + money.format(order.orderDelivery);
            const options = transitions[order.orderStatus] ?? [];
            const form = card.querySelector('form');
            if (options.length) {
                form.hidden = false;
                const select = form.querySelector('select');
                for (const status of options) select.add(new Option(labels[status], status));
                form.addEventListener('submit', async event => {
                    event.preventDefault();
                    const button = form.querySelector('button');
                    button.disabled = true;
                    try {
                        await api('/order/update', { orderId: order._id, orderStatus: select.value });
                        await load();
                    } catch (error) {
                        pageFeedback.textContent = error.message;
                        button.disabled = false;
                    }
                });
            }
            return card;
        }

        async function load() {
            const currentRequest = ++requestNumber;
            pageFeedback.textContent = 'Loading your orders…';
            previous.disabled = next.disabled = true;
            try {
                const params = new URLSearchParams({ page: String(page), limit: String(pageSize), orderStatus: filter.value });
                const { ordersList } = await api('/order/getAll?' + params);
                if (requestNumber !== currentRequest) return;
                if (!ordersList.length && page > 1) {
                    page -= 1;
                    await load();
                    return;
                }
                list.replaceChildren(...ordersList.map(orderCard));
                pageFeedback.textContent = ordersList.some(order => order._id === placed)
                    ? 'Your order was placed.' : ordersList.length ? '' : 'No orders match this view.';
                placed = null;
                filter.closest('label').hidden = false;
                pagination.hidden = page === 1 && ordersList.length < pageSize;
                previous.disabled = page <= 1;
                next.disabled = ordersList.length < pageSize;
                pagination.querySelector('[data-current-page]').textContent = 'Page ' + page;
            } catch (error) {
                if (requestNumber !== currentRequest) return;
                pageFeedback.textContent = error.status === 401 ? 'Sign in to view your orders.' : error.message;
                document.querySelector('[data-orders-login]').hidden = error.status !== 401;
                pagination.hidden = true;
            }
        }

        filter.addEventListener('change', () => { page = 1; load(); });
        previous.addEventListener('click', () => { page -= 1; load(); });
        next.addEventListener('click', () => { page += 1; load(); });
        await load();
    }

    updateBasketCount();
    const pages = [
        ['[data-basket-page]', renderBasket],
        ['[data-account-page]', renderAccount],
        ['[data-orders-page]', renderOrders],
    ];
    for (const [selector, render] of pages) {
        if (document.querySelector(selector)) render().catch(error => { pageFeedback.textContent = error.message; });
    }
})();

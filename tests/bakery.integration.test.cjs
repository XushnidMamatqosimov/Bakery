const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { mkdtemp, rm, readFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { MongoClient, ObjectId } = require('mongoose').mongo;

const mongoUrl = process.env.BAKERY_TEST_MONGO_URL;
const root = path.resolve(__dirname, '..');

async function startServer(t, uri) {
    const cwd = await mkdtemp(path.join(tmpdir(), 'bakery-http-test-'));
    const child = spawn(process.execPath, [path.join(root, 'dist/server.js')], {
        cwd,
        env: {
            ...process.env,
            NODE_ENV: 'test',
            HOST: '127.0.0.1',
            PORT: '0',
            MONGO_URL: uri,
            SESSION_SECRET: randomBytes(32).toString('hex'),
            SECRET_TOKEN: randomBytes(32).toString('hex'),
            COOKIE_SECURE: 'false',
            COOKIE_SAME_SITE: 'lax',
            APP_ORIGINS: 'https://shop.example.test',
            TRUST_PROXY: 'false',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    const exited = once(child, 'exit');
    t.after(async () => {
        child.kill();
        await exited;
        await rm(cwd, { recursive: true, force: true });
    });
    const port = await new Promise((resolve, reject) => {
        let output = '';
        const timer = setTimeout(() => reject(new Error('Bakery server did not start: ' + output)), 20000);
        child.stdout.on('data', buffer => {
            output += buffer.toString();
            const match = output.match(/listening on port (\d+)/);
            if (match) {
                clearTimeout(timer);
                resolve(Number(match[1]));
            }
        });
        child.stderr.on('data', buffer => { output += buffer.toString(); });
        child.once('error', reject);
        child.once('exit', () => {
            clearTimeout(timer);
            reject(new Error('Bakery server exited: ' + output));
        });
    });
    return 'http://127.0.0.1:' + port;
}

function client(base) {
    const cookies = new Map();
    return async (route, { body, method, html, origin } = {}) => {
        const headers = { Accept: html ? 'text/html' : 'application/json' };
        if (cookies.size) headers.Cookie = [...cookies].map(([name, value]) => name + '=' + value).join('; ');
        if (origin) headers.Origin = origin;
        if (body !== undefined && !(body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(body);
        }
        const response = await fetch(base + route, { method: method ?? (body === undefined ? 'GET' : 'POST'), body, headers, redirect: 'manual' });
        for (const cookie of response.headers.getSetCookie()) {
            const pair = cookie.split(';')[0];
            const split = pair.indexOf('=');
            if (pair.slice(split + 1)) cookies.set(pair.slice(0, split), pair.slice(split + 1));
            else cookies.delete(pair.slice(0, split));
        }
        const result = response.headers.get('content-type')?.includes('application/json')
            ? await response.json()
            : await response.text();
        return { status: response.status, headers: response.headers, body: result };
    };
}

function form(values) {
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.set(key, String(value));
    return data;
}

test('built bakery serves catalog, admin changes and transactional customer orders', { skip: !mongoUrl, timeout: 120000 }, async t => {
    const target = new URL(mongoUrl);
    const database = 'burak_bakery_test_' + randomBytes(8).toString('hex');
    target.pathname = '/' + database;
    const mongo = await MongoClient.connect(target.href);
    const db = mongo.db(database);
    t.after(async () => {
        await db.dropDatabase();
        await mongo.close();
    });

    const base = await startServer(t, target.href);
    const guest = client(base);
    const customer = client(base);
    const other = client(base);
    const admin = client(base);
    const password = randomBytes(18).toString('hex');
    const sample = await readFile(path.join(root, 'src/public/img/bakery/hero.jpg'));

    await t.test('authentication, session restoration and admin authorization', async () => {
        assert.equal((await guest('/member/detail')).status, 401);
        assert.equal((await guest('/admin/order/all')).status, 401);
        assert.equal((await guest('/order/create', { body: [] })).status, 401);
        const registered = await customer('/member/signup', {
            body: { memberNick: 'bakery-customer', memberPhone: '5550101', memberPassword: password },
            origin: 'https://shop.example.test',
        });
        assert.equal(registered.status, 201);
        assert.equal(registered.headers.get('access-control-allow-origin'), 'https://shop.example.test');
        assert.equal(registered.headers.get('access-control-allow-credentials'), 'true');
        assert.match(registered.headers.get('set-cookie'), /accessToken=.*HttpOnly.*SameSite=Lax/);
        assert.equal((await customer('/member/detail')).body.memberNick, 'bakery-customer');
        assert.equal((await customer('/admin/login', { body: { memberNick: 'bakery-customer', memberPassword: password } })).status, 403);
        assert.equal((await customer('/admin/product/all')).status, 401);
        assert.equal((await customer('/member/logout', { body: {} })).status, 200);
        assert.equal((await customer('/member/detail')).status, 401);
        assert.equal((await customer('/member/login', { body: { memberNick: 'bakery-customer', memberPassword: password } })).status, 200);
        assert.equal((await other('/member/signup', { body: { memberNick: 'second-customer', memberPhone: '5550102', memberPassword: password } })).status, 201);
        assert.equal((await guest('/member/login', { origin: 'https://unlisted.example.test', body: {} })).status, 403);
        const signup = form({ memberNick: 'bakery-admin', memberPhone: '5550103', memberPassword: password });
        signup.set('memberImage', new Blob([sample], { type: 'image/jpeg' }), 'bakery.jpg');
        assert.equal((await admin('/admin/signup', { body: signup, html: true })).status, 302);
        assert.equal((await admin('/admin/logout')).status, 302);
        assert.equal((await admin('/admin/product/all')).status, 401);
        const login = await admin('/admin/login', { body: { memberNick: 'bakery-admin', memberPassword: password } });
        assert.equal(login.status, 302);
        assert.match(login.headers.get('set-cookie'), /connect\.sid=.*HttpOnly/);
        assert.equal((await admin('/admin/order/all', { html: true })).status, 200);
    });

    let bread;
    let pastry;
    let hidden;
    await t.test('admin product forms, image uploads, filters, sort and historical catalog records', async () => {
        const fields = { productName: 'Country Bread', productCollection: 'BREAD', productPrice: '17.25', productCount: '2', productDesc: 'House loaf', productStatus: 'PROSSESS' };
        const invalidImage = form(fields);
        invalidImage.set('productImages', new Blob(['plain text'], { type: 'image/jpeg' }), 'wrong.jpg');
        assert.equal((await admin('/admin/product/create', { body: invalidImage })).status, 400);
        const oversizedImage = form(fields);
        oversizedImage.set('productImages', new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' }), 'large.jpg');
        assert.equal((await admin('/admin/product/create', { body: oversizedImage })).status, 400);
        const create = form(fields);
        create.set('productImages', new Blob([sample], { type: 'image/jpeg' }), 'loaf.jpg');
        const added = await admin('/admin/product/create', { body: create, html: true });
        assert.equal(added.status, 303);
        const products = await admin('/admin/product/all', { html: true });
        assert.equal(products.status, 200);
        assert.match(products.body, /Country Bread/);
        const breadDoc = await db.collection('products').findOne({ productName: 'Country Bread' });
        bread = String(breadDoc._id);
        assert.match(breadDoc.productImages[0], /^uploads\/products\//);
        assert.equal((await fetch(base + '/' + breadDoc.productImages[0])).headers.get('content-type'), 'image/jpeg');

        const edit = form({ ...fields, productName: 'Country Bread [Fresh]', productPrice: '20.50', productCount: '3', expectedCount: '2', productDesc: 'Updated loaf' });
        edit.set('productImages', new Blob([sample], { type: 'image/jpeg' }), 'replacement.jpg');
        assert.equal((await admin('/admin/product/' + bread, { body: edit, html: true })).status, 303);
        const detail = (await customer('/product/' + bread)).body.result;
        assert.equal(detail.productPrice, 20.50);
        assert.equal(detail.productDesc, 'Updated loaf');
        assert.equal(detail.productCount, 3);
        assert.equal(detail.productViews, 1);
        assert.equal((await customer('/product/' + bread)).body.result.productViews, 1);
        assert.notEqual(detail.productImages[0], breadDoc.productImages[0]);
        assert.equal((await fetch(base + '/' + breadDoc.productImages[0])).status, 200);
        assert.match((await guest('/catalog/' + bread, { html: true })).body, /Country Bread \[Fresh\]/);

        pastry = (await admin('/admin/product/create', { body: { ...fields, productName: 'Croissant', productCollection: 'PASTRY', productPrice: 11, productCount: 1 } })).body.data._id;
        hidden = (await admin('/admin/product/create', { body: { ...fields, productName: 'Hidden cake', productCollection: 'CAKE', productStatus: 'PAUSE' } })).body.data._id;
        const legacy = await db.collection('products').insertOne({ ...fields, productName: 'Legacy lemonade', productCollection: 'DRINKS', productStatus: 'PROCESS', productPrice: 5, productCount: 5 });
        assert.equal((await guest('/product/' + legacy.insertedId)).status, 200);
        assert.equal((await guest('/product/all?productCollection=DRINKS')).body.products[0]._id, String(legacy.insertedId));
        assert.equal((await guest('/product/all?productCollection=BREAD&search=%5BFresh%5D')).body.products[0]._id, bread);
        assert.equal((await guest('/product/all?order=productPrice&direction=desc&limit=1&page=2')).body.products[0]._id, pastry);
        assert.equal((await guest('/product/all?order=productPrice&limit=1')).body.products[0]._id, String(legacy.insertedId));
        assert.equal((await guest('/product/all?order=productViews&limit=1')).body.products[0]._id, bread);
        assert.equal((await guest('/product/all?order=productCount')).status, 400);
        assert.equal((await guest('/product/all?page=0')).status, 400);
        assert.equal((await guest('/product/wrong-id')).status, 400);
        assert.equal((await guest('/product/' + hidden)).status, 404);
        assert.equal((await guest('/product/' + new ObjectId())).status, 404);
        assert.match((await guest('/catalog?search=unknown-thing', { html: true })).body, /No products found/);
        assert.match((await guest('/catalog?limit=1', { html: true })).body, /Next/);
        assert.equal((await guest('/basket', { html: true })).status, 200);
        assert.equal((await guest('/orders', { html: true })).status, 200);
    });

    await t.test('checkout validates stock and uses database prices under competing orders', async () => {
        const line = (productId, itemQuantity) => ({ productId, itemQuantity, itemPrice: 0.01 });
        const count = async id => (await guest('/product/' + id)).body.result.productCount;
        assert.equal((await customer('/order/create', { body: [line(bread, 1.5)] })).status, 400);
        assert.equal((await customer('/order/create', { body: [line(bread, 0)] })).status, 400);
        assert.equal((await customer('/order/create', { body: [line(hidden, 1)] })).status, 409);
        assert.equal((await customer('/order/create', { body: [line(new ObjectId(), 1)] })).status, 404);
        assert.equal((await customer('/order/create', { body: [line(bread, 1), line(pastry, 2)] })).status, 409);
        assert.equal(await count(bread), 3);
        assert.equal(await count(pastry), 1);

        const results = await Promise.all([customer, other].map(shopper => shopper('/order/create', {
            body: [line(bread, 1), line(bread, 1)],
        })));
        const winner = results[0].status === 201 ? customer : other;
        const loser = winner === customer ? other : customer;
        assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
        const { order } = results.find(result => result.status === 201).body;
        assert.equal(order.orderTotal, 46);
        assert.equal(order.orderDelivery, 5);
        assert.equal(order.orderStatus, 'PAUSE');
        assert.equal(await count(bread), 1);
        const { ordersList } = (await winner('/order/getAll?page=1&limit=5&orderStatus=PAUSE')).body;
        assert.equal(ordersList.length, 1);
        assert.equal(ordersList[0].orderItems.length, 1);
        assert.equal(ordersList[0].orderItems[0].itemQuantity, 2);
        assert.equal(ordersList[0].orderItems[0].itemPrice, 20.5);
        assert.equal(ordersList[0].productData[0]._id, bread);
        const transition = (shopper, orderStatus, orderId = order._id) => shopper('/order/update', { body: { orderId, orderStatus } });
        assert.equal((await transition(loser, 'DELETE')).status, 404);
        assert.equal((await transition(winner, 'FINISH')).status, 409);
        assert.equal((await transition(winner, 'PROCESS')).status, 200);
        assert.equal((await transition(winner, 'PAUSE')).status, 200);
        assert.equal((await transition(winner, 'PROCESS')).status, 200);
        assert.equal((await winner('/member/detail')).body.memberPoints, 1);
        const cancel = () => admin('/admin/order/update', { body: { orderId: order._id, orderStatus: 'DELETE' } });
        const cancelled = await Promise.all([cancel(), cancel()]);
        assert.equal(cancelled.every(result => result.status === 200), true);
        assert.equal(await count(bread), 3);
        assert.equal((await transition(winner, 'PROCESS')).status, 409);
        assert.match((await admin('/admin/order/all', { html: true })).body, /Cancelled/);

        const legacy = await db.collection('orders').insertOne({ memberId: new ObjectId(order.memberId), orderStatus: 'PAUSE', orderTotal: 20.5, orderDelivery: 0, createdAt: new Date() });
        await db.collection('oderItems').insertOne({ orderId: legacy.insertedId, productId: new ObjectId(bread), itemQuantity: 1, itemPrice: 20.5 });
        assert.equal((await transition(winner, 'DELETE', String(legacy.insertedId))).status, 200);
        assert.equal(await count(bread), 3);

        const stockUpdate = await admin('/admin/product/' + bread, { body: { productCount: 6 } });
        assert.equal(stockUpdate.status, 200);
        const free = await winner('/order/create', { body: [line(bread, 5)] });
        assert.equal(free.body.order.orderDelivery, 0);
        assert.equal(free.body.order.orderTotal, 102.5);
        assert.equal((await transition(winner, 'PROCESS', free.body.order._id)).status, 200);
        assert.equal((await transition(winner, 'FINISH', free.body.order._id)).status, 200);
        assert.equal((await transition(winner, 'DELETE', free.body.order._id)).status, 409);
        assert.equal(await count(bread), 1);
    });
});

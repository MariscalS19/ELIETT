import crypto from 'node:crypto';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import { argon2id } from 'hash-wasm';

dotenv.config({ path: ['.env.local', '.env'] });

const reset = process.argv.includes('--reset');
const adminUsername = process.env.SEED_ADMIN_USERNAME || 'eliett';
const adminPassword = process.env.SEED_ADMIN_PASSWORD;

if (!adminPassword) {
    console.error(
        'Set SEED_ADMIN_PASSWORD before running the seed. The password is never stored in plain text.'
    );
    process.exit(1);
}

const requiredDatabaseVariables = [
    'DB_HOST',
    'DB_USER',
    'DB_PASSWORD',
    'DB_NAME',
];
const missingDatabaseVariables = requiredDatabaseVariables.filter(
    (name) => !process.env[name]
);

if (missingDatabaseVariables.length > 0) {
    console.error(
        `Missing database configuration: ${missingDatabaseVariables.join(', ')}`
    );
    process.exit(1);
}

const products = [
    {
        baseSku: 'EL-001',
        model: 'Vestido Aura',
        name: 'Vestido Aura',
        description: 'Vestido ligero de silueta fluida para uso diario.',
        composition: '100% algodón',
        color: 'Negro',
        isPublic: true,
        gdlPrice: 1290,
        foreignerPrice: 79,
        images: ['/mainCover.webp', '/loginCover.webp'],
        variants: [
            { size: 'S', stock: 5 },
            { size: 'M', stock: 8 },
            { size: 'L', stock: 3 },
        ],
    },
    {
        baseSku: 'EL-002',
        model: 'Blusa Nube',
        name: 'Blusa Nube',
        description: 'Blusa de corte relajado y acabado suave.',
        composition: '55% lino, 45% algodón',
        color: 'Marfil',
        isPublic: true,
        gdlPrice: 890,
        foreignerPrice: 55,
        images: ['/loginCover.webp'],
        variants: [
            { size: 'S', stock: 4 },
            { size: 'M', stock: 6 },
            { size: 'L', stock: 2 },
        ],
    },
    {
        baseSku: 'EL-003',
        model: 'Top Brisa',
        name: 'Top Brisa',
        description: 'Top básico de líneas limpias y ajuste cómodo.',
        composition: '95% algodón, 5% elastano',
        color: 'Arena',
        isPublic: false,
        gdlPrice: 590,
        foreignerPrice: 36,
        images: ['/mainCover.webp'],
        variants: [
            { size: 'S', stock: 7 },
            { size: 'M', stock: 7 },
            { size: 'L', stock: 4 },
        ],
    },
];

const schema = [
    `CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        username VARCHAR(100) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY users_username_unique (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS products (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        base_sku VARCHAR(100) NOT NULL,
        model VARCHAR(150) NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        composition VARCHAR(255) NOT NULL,
        color VARCHAR(100) NOT NULL,
        is_public BOOLEAN NOT NULL DEFAULT TRUE,
        gdl_price DECIMAL(10, 2) NOT NULL,
        foreigner_price DECIMAL(10, 2) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY products_base_sku_unique (base_sku)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS product_variants (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        product_id INT UNSIGNED NOT NULL,
        size ENUM('S', 'M', 'L') NOT NULL,
        stock INT UNSIGNED NOT NULL DEFAULT 0,
        sku VARCHAR(120) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY product_variants_sku_unique (sku),
        UNIQUE KEY product_variants_product_size_unique (product_id, size),
        CONSTRAINT product_variants_product_fk
            FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS product_images (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        product_id INT UNSIGNED NOT NULL,
        image_url VARCHAR(2048) NOT NULL,
        position INT UNSIGNED NOT NULL DEFAULT 1,
        PRIMARY KEY (id),
        CONSTRAINT product_images_product_fk
            FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
});

let transactionStarted = false;

try {
    for (const statement of schema) {
        await connection.query(statement);
    }

    const salt = crypto.randomBytes(16);
    const passwordHash = await argon2id({
        password: adminPassword,
        salt,
        parallelism: 1,
        iterations: 3,
        memorySize: 65536,
        hashLength: 32,
        outputType: 'encoded',
    });

    await connection.beginTransaction();
    transactionStarted = true;

    if (reset) {
        await connection.query('DELETE FROM product_images');
        await connection.query('DELETE FROM product_variants');
        await connection.query('DELETE FROM products');
        await connection.query('DELETE FROM users');
    }

    await connection.execute(
        `INSERT INTO users (username, password_hash)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
        [adminUsername, passwordHash]
    );

    for (const product of products) {
        await connection.execute(
            `INSERT INTO products
                (base_sku, model, name, description, composition, color, is_public, gdl_price, foreigner_price)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                model = VALUES(model),
                name = VALUES(name),
                description = VALUES(description),
                composition = VALUES(composition),
                color = VALUES(color),
                is_public = VALUES(is_public),
                gdl_price = VALUES(gdl_price),
                foreigner_price = VALUES(foreigner_price)`,
            [
                product.baseSku,
                product.model,
                product.name,
                product.description,
                product.composition,
                product.color,
                product.isPublic,
                product.gdlPrice,
                product.foreignerPrice,
            ]
        );

        const [productRows] = await connection.execute(
            'SELECT id FROM products WHERE base_sku = ?',
            [product.baseSku]
        );
        const productId = productRows[0].id;

        await connection.execute(
            'DELETE FROM product_images WHERE product_id = ?',
            [productId]
        );
        await connection.execute(
            'DELETE FROM product_variants WHERE product_id = ?',
            [productId]
        );

        for (const [index, imageUrl] of product.images.entries()) {
            await connection.execute(
                'INSERT INTO product_images (product_id, image_url, position) VALUES (?, ?, ?)',
                [productId, imageUrl, index + 1]
            );
        }

        for (const variant of product.variants) {
            await connection.execute(
                'INSERT INTO product_variants (product_id, size, stock, sku) VALUES (?, ?, ?, ?)',
                [productId, variant.size, variant.stock, `${product.baseSku}-${variant.size}`]
            );
        }
    }

    await connection.commit();
    transactionStarted = false;
    console.log(
        `Seed complete: ${products.length} products and admin "${adminUsername}".${reset ? ' Existing app data was reset.' : ''}`
    );
} catch (error) {
    if (transactionStarted) {
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error('Database rollback failed:', rollbackError);
        }
    }
    console.error('Database seed failed:', error);
    process.exitCode = 1;
} finally {
    await connection.end();
}

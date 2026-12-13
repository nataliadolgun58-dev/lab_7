CREATE TABLE IF NOT EXISTS inventory (
    id             SERIAL PRIMARY KEY,
    inventory_name VARCHAR(200) NOT NULL
                   CHECK (length(trim(inventory_name)) > 0),
    description    TEXT NOT NULL DEFAULT '',
    photo_filename VARCHAR(100),
    photo_mime     VARCHAR(50),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
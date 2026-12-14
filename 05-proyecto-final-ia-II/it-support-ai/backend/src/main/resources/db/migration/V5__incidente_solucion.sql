ALTER TABLE incidente
    ADD COLUMN solucion         TEXT,
    ADD COLUMN solucion_origen  VARCHAR(20),
    ADD COLUMN solucion_fuentes TEXT,
    ADD CONSTRAINT ck_incidente_solucion_origen CHECK (solucion_origen IN ('MANUAL', 'IA'));

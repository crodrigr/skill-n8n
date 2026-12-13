CREATE TABLE categorias (
  id     SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
);

CREATE TABLE articulos (
  id             SERIAL PRIMARY KEY,
  categoria_id   INT  NOT NULL REFERENCES categorias(id),
  titulo         TEXT NOT NULL,
  problema       TEXT NOT NULL,
  activo         BOOLEAN NOT NULL DEFAULT true,
  verificado     BOOLEAN NOT NULL DEFAULT false,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  indexado_en    TIMESTAMPTZ            -- NULL = nunca indexado
);

CREATE TABLE pasos_solucion (
  articulo_id INT  NOT NULL REFERENCES articulos(id) ON DELETE CASCADE,
  orden       INT  NOT NULL,
  descripcion TEXT NOT NULL,
  PRIMARY KEY (articulo_id, orden)
);

-- Marca el artículo como modificado cuando cambia su contenido
CREATE FUNCTION marcar_articulo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.actualizado_en := now();
  RETURN NEW;
END $$;

CREATE TRIGGER trg_articulo
BEFORE UPDATE OF categoria_id, titulo, problema, activo, verificado ON articulos
FOR EACH ROW EXECUTE FUNCTION marcar_articulo();

-- Lo mismo cuando cambian sus pasos
CREATE FUNCTION marcar_por_paso() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE articulos SET actualizado_en = now()
  WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.articulo_id ELSE NEW.articulo_id END;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_paso
AFTER INSERT OR UPDATE OR DELETE ON pasos_solucion
FOR EACH ROW EXECUTE FUNCTION marcar_por_paso();

INSERT INTO categorias (nombre) VALUES ('Red'), ('Impresoras'), ('Cuentas');

INSERT INTO articulos (categoria_id, titulo, problema, verificado) VALUES
  (1, 'Wi-Fi conectado sin Internet', 'El equipo muestra la red Wi-Fi conectada pero ninguna página carga.', true),
  (2, 'La impresora no imprime', 'Los trabajos quedan en la cola de impresión y no salen.', true),
  (3, 'Cuenta bloqueada', 'El usuario no puede iniciar sesión tras varios intentos fallidos.', true),
  (1, 'VPN lenta', 'La conexión por VPN funciona muy despacio.', false);

INSERT INTO pasos_solucion (articulo_id, orden, descripcion) VALUES
  (1, 1, 'Comprobar la dirección IP del equipo.'),
  (1, 2, 'Probar con ping a 8.8.8.8 y revisar el DNS.'),
  (1, 3, 'Renovar la IP o reiniciar el router.'),
  (2, 1, 'Cancelar los trabajos de la cola.'),
  (2, 2, 'Reiniciar el servicio de impresión.'),
  (3, 1, 'Verificar la identidad del usuario.'),
  (3, 2, 'Desbloquear la cuenta y forzar el cambio de contraseña.'),
  (4, 1, 'Revisar el servidor VPN seleccionado.');
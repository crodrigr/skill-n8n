package com.soporteia.shared.infrastructure.persistence;

import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import com.zaxxer.hikari.HikariDataSource;

/**
 * Antes de que el DataSource se use (y, por tanto, antes de Flyway) garantiza que la base exista.
 * Toma URL y credenciales del propio DataSource, de modo que respeta cualquier origen de configuración.
 * Se desactiva con {@code app.database.auto-create=false}.
 */
@Configuration
class BaseDeDatosAutoConfig {

    @Bean
    static BeanPostProcessor creadorDeBaseDeDatos(Environment env) {
        return new BeanPostProcessor() {
            private boolean hecho;

            @Override
            public Object postProcessAfterInitialization(Object bean, String beanName) {
                if (!hecho && bean instanceof HikariDataSource ds
                        && env.getProperty("app.database.auto-create", Boolean.class, true)) {
                    hecho = true;
                    CreadorBaseDeDatos.asegurar(ds.getJdbcUrl(), ds.getUsername(), ds.getPassword());
                }
                return bean;
            }
        };
    }
}

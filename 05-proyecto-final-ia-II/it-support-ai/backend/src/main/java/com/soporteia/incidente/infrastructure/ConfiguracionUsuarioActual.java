package com.soporteia.incidente.infrastructure;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.soporteia.incidente.application.UsuarioActual;
import com.soporteia.shared.infrastructure.config.AppProperties;

@Configuration
class ConfiguracionUsuarioActual {

    @Bean
    UsuarioActual usuarioActual(AppProperties props) {
        return props::defaultUserId;
    }

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}

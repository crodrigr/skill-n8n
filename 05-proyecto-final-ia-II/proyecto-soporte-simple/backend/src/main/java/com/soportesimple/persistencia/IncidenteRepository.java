package com.soportesimple.persistencia;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** Spring genera la implementación: no hay que escribir SQL. */
public interface IncidenteRepository extends JpaRepository<Incidente, Long> {
    List<Incidente> findAllByOrderByIdDesc();
}

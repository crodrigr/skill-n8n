package com.soporteia.incidente.infrastructure.persistence;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.soporteia.incidente.domain.IncidenteFiltro;

import jakarta.persistence.criteria.Predicate;

final class IncidenteSpecifications {

    private IncidenteSpecifications() {
    }

    static Specification<IncidenteJpaEntity> desde(IncidenteFiltro f) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (f.estado() != null) p.add(cb.equal(root.get("estado"), f.estado()));
            if (f.prioridad() != null) p.add(cb.equal(root.get("prioridad"), f.prioridad()));
            if (f.categoriaId() != null) p.add(cb.equal(root.get("categoriaId"), f.categoriaId()));
            if (f.texto() != null && !f.texto().isBlank()) {
                p.add(cb.like(cb.lower(root.get("titulo")), "%" + escapar(f.texto().trim().toLowerCase()) + "%", '\\'));
            }
            if (f.desde() != null) p.add(cb.greaterThanOrEqualTo(root.get("fechaCreacion"), f.desde()));
            if (f.hasta() != null) p.add(cb.lessThan(root.get("fechaCreacion"), f.hasta()));
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    static String escapar(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}

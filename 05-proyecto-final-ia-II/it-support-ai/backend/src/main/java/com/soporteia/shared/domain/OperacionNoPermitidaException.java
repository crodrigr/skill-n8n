package com.soporteia.shared.domain;

public class OperacionNoPermitidaException extends ConflictoException {
    public OperacionNoPermitidaException(String message) {
        super(message);
    }
}

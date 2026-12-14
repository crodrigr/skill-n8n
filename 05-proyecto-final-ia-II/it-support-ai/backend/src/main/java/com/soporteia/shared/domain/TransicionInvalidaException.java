package com.soporteia.shared.domain;

public class TransicionInvalidaException extends ConflictoException {
    public TransicionInvalidaException(String message) {
        super(message);
    }
}

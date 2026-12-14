package com.soporteia;

import org.springframework.boot.SpringApplication;

public class TestSoporteIaApplication {

	public static void main(String[] args) {
		SpringApplication.from(SoporteIaApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}

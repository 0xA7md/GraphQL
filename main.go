package main

import (
	"log"
	"net/http"
)

func main() {
	fs := http.FileServer(http.Dir("."))
	http.Handle("/", fs)

	log.Println("Server starting on http://localhost:5611")
	if err := http.ListenAndServe(":5611", nil); err != nil {
		log.Fatal(err)
	}
}

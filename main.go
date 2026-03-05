package main

import (
	"log"
	"net/http"
)

func main() {
	fs := http.FileServer(http.Dir("."))
	http.Handle("/", fs)

	log.Println("Server starting on http://localhost:5173")
	if err := http.ListenAndServe(":5173", nil); err != nil {
		log.Fatal(err)
	}
}

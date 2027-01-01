package com.projects.labyrinth.config;

import com.projects.labyrinth.entity.Riddle;
import com.projects.labyrinth.repository.RiddleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final RiddleRepository riddleRepository;

    @Override
    public void run(String... args) {
        if (riddleRepository.count() == 0) {
            List<Riddle> questions = List.of(
                    // DSA
                    createQuestion(
                            "Which linear data structure follows the Last-In, First-Out (LIFO) principle?",
                            "stack",
                            "EASY"
                    ),
                    createQuestion(
                            "Which linear data structure follows First-In, First-Out (FIFO) order and powers Breadth-First Search?",
                            "queue",
                            "EASY"
                    ),
                    createQuestion(
                            "What programming technique solves a problem by having a function call itself on smaller subproblems?",
                            "recursion",
                            "EASY"
                    ),
                    createQuestion(
                            "What technique maps keys of arbitrary size to fixed-size array indices for O(1) average lookup?",
                            "hashing",
                            "MEDIUM"
                    ),
                    createQuestion(
                            "Which complete binary tree data structure is commonly used to implement a priority queue?",
                            "heap",
                            "MEDIUM"
                    ),
                    createQuestion(
                            "Which prefix-tree data structure is optimized for fast dictionary and autocomplete lookups?",
                            "trie",
                            "MEDIUM"
                    ),
                    createQuestion(
                            "Which non-linear data structure consists of vertices connected by edges?",
                            "graph",
                            "EASY"
                    ),
                    createQuestion(
                            "Which hierarchical, acyclic connected data structure starts from a single root node?",
                            "tree",
                            "EASY"
                    ),
                    createQuestion(
                            "What 3-letter graph traversal algorithm explores all neighbors level by level using a queue?",
                            "bfs",
                            "EASY"
                    ),
                    createQuestion(
                            "What 3-letter graph traversal algorithm explores as deep as possible along each branch before backtracking?",
                            "dfs",
                            "EASY"
                    ),

                    // Operating Systems & Concurrency
                    createQuestion(
                            "What operating system condition occurs when two or more processes wait indefinitely for resources held by each other?",
                            "deadlock",
                            "MEDIUM"
                    ),
                    createQuestion(
                            "Which synchronization lock allows only one thread at a time to enter a critical section?",
                            "mutex",
                            "MEDIUM"
                    ),
                    createQuestion(
                            "Which signaling synchronization primitive uses an integer counter to control access to shared resources?",
                            "semaphore",
                            "HARD"
                    ),
                    createQuestion(
                            "What memory management scheme divides physical memory into fixed-size frames and logical memory into equal-sized pages?",
                            "paging",
                            "MEDIUM"
                    ),
                    createQuestion(
                            "What is the core component of an operating system that manages CPU, memory, and hardware interactions?",
                            "kernel",
                            "EASY"
                    ),
                    createQuestion(
                            "What is the smallest lightweight unit of execution scheduled within a process?",
                            "thread",
                            "EASY"
                    ),

                    // Computer Networks
                    createQuestion(
                            "Which 3-letter internet protocol translates human-readable domain names into IP addresses?",
                            "dns",
                            "EASY"
                    ),
                    createQuestion(
                            "Which 3-letter connection-oriented transport protocol guarantees reliable, ordered delivery of packets?",
                            "tcp",
                            "EASY"
                    ),
                    createQuestion(
                            "Which 3-letter connectionless transport protocol prioritizes low latency over guaranteed delivery?",
                            "udp",
                            "EASY"
                    ),
                    createQuestion(
                            "Which 4-letter application-layer protocol powers web browsers requesting pages from servers?",
                            "http",
                            "EASY"
                    ),
                    createQuestion(
                            "What network security system monitors and filters incoming and outgoing traffic based on rules?",
                            "firewall",
                            "EASY"
                    ),

                    // Databases
                    createQuestion(
                            "What 3-letter standard language is used to query and manipulate data in relational databases?",
                            "sql",
                            "EASY"
                    ),
                    createQuestion(
                            "What 4-letter acronym stands for Atomicity, Consistency, Isolation, and Durability in database transactions?",
                            "acid",
                            "MEDIUM"
                    ),

                    // Architecture & Compilers
                    createQuestion(
                            "What high-speed hardware memory sits between the CPU and RAM to store frequently accessed data?",
                            "cache",
                            "EASY"
                    ),
                    createQuestion(
                            "What program translates high-level source code into machine code before execution?",
                            "compiler",
                            "EASY"
                    )
            );

            riddleRepository.saveAll(questions);
            System.out.println("Database seeded with 25 CS quiz questions!");
        }
    }

    private Riddle createQuestion(String question, String answer, String difficulty) {
        Riddle riddle = new Riddle();
        riddle.setQuestion(question);
        riddle.setAnswer(answer);
        riddle.setDifficulty(difficulty);
        return riddle;
    }
}

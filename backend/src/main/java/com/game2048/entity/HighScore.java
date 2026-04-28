package com.game2048.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "high_scores")
public class HighScore {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "board_size", nullable = false)
    private int boardSize;
    
    @Column(name = "score", nullable = false)
    private int score;
    
    @Column(name = "player_name")
    private String playerName;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    public HighScore() {
        this.createdAt = LocalDateTime.now();
    }
    
    public HighScore(int boardSize, int score, String playerName) {
        this.boardSize = boardSize;
        this.score = score;
        this.playerName = playerName;
        this.createdAt = LocalDateTime.now();
    }
    
    // Getters and Setters
    public Long getId() {
        return id;
    }
    
    public void setId(Long id) {
        this.id = id;
    }
    
    public int getBoardSize() {
        return boardSize;
    }
    
    public void setBoardSize(int boardSize) {
        this.boardSize = boardSize;
    }
    
    public int getScore() {
        return score;
    }
    
    public void setScore(int score) {
        this.score = score;
    }
    
    public String getPlayerName() {
        return playerName;
    }
    
    public void setPlayerName(String playerName) {
        this.playerName = playerName;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
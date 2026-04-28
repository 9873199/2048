package com.game2048.repository;

import com.game2048.entity.HighScore;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HighScoreRepository extends JpaRepository<HighScore, Long> {
    
    List<HighScore> findByBoardSizeOrderByScoreDesc(int boardSize);
    
    @Query("SELECT MAX(h.score) FROM HighScore h WHERE h.boardSize = :boardSize")
    Integer findMaxScoreByBoardSize(int boardSize);
    
    @Query("SELECT h FROM HighScore h WHERE h.boardSize = :boardSize ORDER BY h.score DESC LIMIT 10")
    List<HighScore> findTop10ByBoardSizeOrderByScoreDesc(int boardSize);
}
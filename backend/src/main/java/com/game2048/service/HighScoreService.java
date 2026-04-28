package com.game2048.service;

import com.game2048.entity.HighScore;
import com.game2048.repository.HighScoreRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class HighScoreService {
    
    @Autowired
    private HighScoreRepository highScoreRepository;
    
    public HighScore submitScore(int boardSize, int score, String playerName) {
        Integer currentMaxScore = highScoreRepository.findMaxScoreByBoardSize(boardSize);
        if (currentMaxScore == null || score > currentMaxScore) {
            HighScore highScore = new HighScore(boardSize, score, playerName);
            return highScoreRepository.save(highScore);
        }
        return null;
    }
    
    public Integer getMaxScore(int boardSize) {
        Integer maxScore = highScoreRepository.findMaxScoreByBoardSize(boardSize);
        return maxScore != null ? maxScore : 0;
    }
    
    public List<HighScore> getLeaderboard(int boardSize) {
        return highScoreRepository.findTop10ByBoardSizeOrderByScoreDesc(boardSize);
    }
}
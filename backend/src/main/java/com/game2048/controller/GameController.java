package com.game2048.controller;

import com.game2048.entity.HighScore;
import com.game2048.service.HighScoreService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/game")
@CrossOrigin(origins = "*")
public class GameController {
    
    @Autowired
    private HighScoreService highScoreService;
    
    @PostMapping("/submit-score")
    public ResponseEntity<Map<String, Object>> submitScore(
            @RequestBody Map<String, Object> request) {
        
        int boardSize = (int) request.get("boardSize");
        int score = (int) request.get("score");
        String playerName = (String) request.getOrDefault("playerName", "Anonymous");
        
        HighScore savedScore = highScoreService.submitScore(boardSize, score, playerName);
        
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("isNewHighScore", savedScore != null);
        result.put("maxScore", highScoreService.getMaxScore(boardSize));
        
        return ResponseEntity.ok(result);
    }
    
    @GetMapping("/max-score/{boardSize}")
    public ResponseEntity<Map<String, Object>> getMaxScore(@PathVariable int boardSize) {
        Integer maxScore = highScoreService.getMaxScore(boardSize);
        
        Map<String, Object> result = new HashMap<>();
        result.put("boardSize", boardSize);
        result.put("maxScore", maxScore);
        
        return ResponseEntity.ok(result);
    }
    
    @GetMapping("/leaderboard/{boardSize}")
    public ResponseEntity<List<HighScore>> getLeaderboard(@PathVariable int boardSize) {
        List<HighScore> leaderboard = highScoreService.getLeaderboard(boardSize);
        return ResponseEntity.ok(leaderboard);
    }
}
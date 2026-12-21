package com.learnova.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "assessment_questions")
public class AssessmentQuestion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assessment_id", nullable = false)
    private Assessment assessment;

    @Column(name = "question_id")
    private Long questionId;

    @Column(name = "question_order", nullable = false)
    private int questionOrder;

    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal marks;

    @Column(name = "snapshot_text", nullable = false, columnDefinition = "TEXT")
    private String snapshotText;

    @Enumerated(EnumType.STRING)
    @Column(name = "snapshot_type", nullable = false, length = 32)
    private QuestionType snapshotType;

    @Enumerated(EnumType.STRING)
    @Column(name = "snapshot_difficulty", nullable = false, length = 32)
    private DifficultyLevel snapshotDifficulty;

    @Column(name = "snapshot_topic", nullable = false, length = 150)
    private String snapshotTopic;

    @Column(name = "snapshot_correct_answer", nullable = false, columnDefinition = "TEXT")
    private String snapshotCorrectAnswer;

    @Column(name = "snapshot_explanation", columnDefinition = "TEXT")
    private String snapshotExplanation;

    @Column(name = "snapshot_options_json", columnDefinition = "TEXT")
    private String snapshotOptionsJson;

    @Column(name = "snapshot_source_json", columnDefinition = "TEXT")
    private String snapshotSourceJson;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Assessment getAssessment() { return assessment; }
    public void setAssessment(Assessment assessment) { this.assessment = assessment; }
    public Long getQuestionId() { return questionId; }
    public void setQuestionId(Long questionId) { this.questionId = questionId; }
    public int getQuestionOrder() { return questionOrder; }
    public void setQuestionOrder(int questionOrder) { this.questionOrder = questionOrder; }
    public BigDecimal getMarks() { return marks; }
    public void setMarks(BigDecimal marks) { this.marks = marks; }
    public String getSnapshotText() { return snapshotText; }
    public void setSnapshotText(String snapshotText) { this.snapshotText = snapshotText; }
    public QuestionType getSnapshotType() { return snapshotType; }
    public void setSnapshotType(QuestionType snapshotType) { this.snapshotType = snapshotType; }
    public DifficultyLevel getSnapshotDifficulty() { return snapshotDifficulty; }
    public void setSnapshotDifficulty(DifficultyLevel snapshotDifficulty) { this.snapshotDifficulty = snapshotDifficulty; }
    public String getSnapshotTopic() { return snapshotTopic; }
    public void setSnapshotTopic(String snapshotTopic) { this.snapshotTopic = snapshotTopic; }
    public String getSnapshotCorrectAnswer() { return snapshotCorrectAnswer; }
    public void setSnapshotCorrectAnswer(String snapshotCorrectAnswer) { this.snapshotCorrectAnswer = snapshotCorrectAnswer; }
    public String getSnapshotExplanation() { return snapshotExplanation; }
    public void setSnapshotExplanation(String snapshotExplanation) { this.snapshotExplanation = snapshotExplanation; }
    public String getSnapshotOptionsJson() { return snapshotOptionsJson; }
    public void setSnapshotOptionsJson(String snapshotOptionsJson) { this.snapshotOptionsJson = snapshotOptionsJson; }
    public String getSnapshotSourceJson() { return snapshotSourceJson; }
    public void setSnapshotSourceJson(String snapshotSourceJson) { this.snapshotSourceJson = snapshotSourceJson; }
}

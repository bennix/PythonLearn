const questions = [
    {
        topic: "Lists",
        id: "lists_q1",
        question: "Which of the following is the correct way to create an empty list in Python?",
        options: ["list()", "[]", "Both a and b", "None of the above"],
        correctAnswer: "Both a and b"
    },
    {
        topic: "Lists",
        id: "lists_q2",
        question: "What is the output of `my_list = [1, 2, 3]; print(my_list[1])`?",
        options: ["1", "2", "3", "[1, 2, 3]"],
        correctAnswer: "2"
    }
    // Example for other topics (currently no questions for them):
    // { topic: "Tuples", id: "tuples_q1", question: "...", options: [], correctAnswer: "..." }
];

const PROGRESS_STORAGE_KEY = 'pythonQuizProgress';

// --- Progress Tracking Functions ---
function getProgress() {
    try {
        const progressJson = localStorage.getItem(PROGRESS_STORAGE_KEY);
        return progressJson ? JSON.parse(progressJson) : {};
    } catch (e) {
        console.error("Error reading progress from localStorage:", e);
        return {};
    }
}

function saveProgress(progressData) {
    try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressData));
    } catch (e) {
        console.error("Error saving progress to localStorage:", e);
    }
}

function showProgressSummary() {
    const progress = getProgress();
    console.log("Current Quiz Progress:", progress);
    const summaryElement = document.getElementById('progress-summary-area');
    if (summaryElement) {
        summaryElement.innerHTML = `<pre>${JSON.stringify(progress, null, 2)}</pre>`;
    } else {
        console.log("To display progress summary on page, add an element with id='progress-summary-area'.");
    }
}
// --- End Progress Tracking Functions ---

// --- Progress Analysis Functions ---
function getIncorrectAnswers() {
    const progress = getProgress();
    const incorrect = [];
    for (const question of questions) {
        const questionProgress = progress[question.id];
        if (questionProgress && !questionProgress.answeredCorrectly) {
            incorrect.push({
                ...question,
                userAnswer: questionProgress.selectedAnswer
            });
        }
    }
    return incorrect;
}

function getTopicStatus(topicName) {
    const progress = getProgress();
    const topicQuestions = questions.filter(q => q.topic === topicName);
    
    if (topicQuestions.length === 0) {
        // For topics explicitly listed in nav but without questions in `questions` array
        return { started: false, completed: false, incorrectCount: 0, correctCount: 0, totalQuestions: 0, answeredQuestions: 0, hasContent: false };
    }

    let answeredCount = 0;
    let correctCount = 0;
    let incorrectCount = 0;

    for (const question of topicQuestions) {
        const questionProgress = progress[question.id];
        if (questionProgress) {
            answeredCount++;
            if (questionProgress.answeredCorrectly) {
                correctCount++;
            } else {
                incorrectCount++;
            }
        }
    }

    const started = answeredCount > 0;
    // Completed means all questions in the topic are answered AND all are correct.
    const completed = (answeredCount === topicQuestions.length) && (correctCount === topicQuestions.length); 

    return {
        started: started,
        completed: completed,
        incorrectCount: incorrectCount,
        correctCount: correctCount,
        totalQuestions: topicQuestions.length,
        answeredQuestions: answeredCount,
        hasContent: true
    };
}
// --- End Progress Analysis Functions ---

// --- UI Display Functions ---
function displayTopic(topicName) {
    const contentArea = document.getElementById('content-area');
    const reviewArea = document.getElementById('review-mistakes-area');

    if (reviewArea) reviewArea.style.display = 'none';
    if (contentArea) contentArea.style.display = 'block';
    
    const topicQuestions = questions.filter(q => q.topic === topicName);

    if (topicQuestions.length > 0) {
        // For now, display the first question of the topic.
        // Future enhancement: display first unanswered, or first question if all answered.
        displayQuestion(topicQuestions[0].id);
    } else {
        contentArea.innerHTML = `<h2>${topicName}</h2><p>Coming Soon: Questions for ${topicName}.</p>`;
    }
    updateNavigationAppearance(); // Update nav appearance when a topic is selected
}

function displayQuestion(questionId) {
    const questionObj = questions.find(q => q.id === questionId);
    const contentArea = document.getElementById('content-area');
    const reviewArea = document.getElementById('review-mistakes-area');

    if (!questionObj || !contentArea) {
        console.error("Question not found or content area missing.");
        if (contentArea) contentArea.innerHTML = '<p>Error: Question could not be loaded.</p>';
        return;
    }
    
    if (reviewArea) reviewArea.style.display = 'none';
    contentArea.style.display = 'block';
    contentArea.innerHTML = ''; 

    const questionText = document.createElement('h3');
    questionText.textContent = questionObj.question;
    contentArea.appendChild(questionText);

    const optionsList = document.createElement('ul');
    optionsList.style.listStyleType = 'none';
    optionsList.style.padding = '0';
    optionsList.id = `options_${questionObj.id}`;

    questionObj.options.forEach((optionText) => {
        const listItem = document.createElement('li');
        listItem.textContent = optionText;
        listItem.dataset.optionValue = optionText;
        listItem.style.padding = '8px';
        listItem.style.border = '1px solid #ddd';
        listItem.style.marginBottom = '5px';
        listItem.style.cursor = 'pointer';
        listItem.onclick = function() {
            checkAnswer(questionObj.id, this.dataset.optionValue);
        };
        optionsList.appendChild(listItem);
    });
    contentArea.appendChild(optionsList);

    const feedbackArea = document.createElement('div');
    feedbackArea.id = `feedback_${questionObj.id}`;
    feedbackArea.style.marginTop = '15px';
    feedbackArea.style.padding = '10px';
    feedbackArea.style.border = '1px solid transparent';
    contentArea.appendChild(feedbackArea);
}

function checkAnswer(questionId, selectedOptionValue) {
    const questionObj = questions.find(q => q.id === questionId);
    const feedbackArea = document.getElementById(`feedback_${questionId}`);
    const optionsContainer = document.getElementById(`options_${questionId}`);

    if (!questionObj || !feedbackArea || !optionsContainer) {
        console.error("Could not find question, feedback/options for checking.");
        return;
    }

    const optionsElements = optionsContainer.getElementsByTagName('li');
    let selectedOptionElement = null;

    for (let i = 0; i < optionsElements.length; i++) {
        optionsElements[i].style.cursor = 'default';
        optionsElements[i].onclick = null;
        if (optionsElements[i].dataset.optionValue === selectedOptionValue) {
            selectedOptionElement = optionsElements[i];
        }
    }

    if (selectedOptionElement) selectedOptionElement.classList.add('selected-answer');

    let isCorrect = false;
    if (selectedOptionValue === questionObj.correctAnswer) {
        feedbackArea.textContent = "Correct!";
        feedbackArea.style.borderColor = 'lightgreen';
        feedbackArea.style.backgroundColor = '#e6ffe6';
        if (selectedOptionElement) selectedOptionElement.classList.add('correct-answer');
        isCorrect = true;
    } else {
        feedbackArea.textContent = `Incorrect. The correct answer is: ${questionObj.correctAnswer}.`;
        feedbackArea.style.borderColor = '#ffdddd';
        feedbackArea.style.backgroundColor = '#ffeeee';
        if (selectedOptionElement) selectedOptionElement.classList.add('incorrect-answer');
        for (let i = 0; i < optionsElements.length; i++) {
            if (optionsElements[i].dataset.optionValue === questionObj.correctAnswer) {
                optionsElements[i].classList.add('correct-answer');
                break;
            }
        }
        isCorrect = false;
    }

    const currentProgress = getProgress();
    currentProgress[questionId] = {
        answeredCorrectly: isCorrect,
        selectedAnswer: selectedOptionValue,
        timestamp: new Date().toISOString(),
        topic: questionObj.topic
    };
    saveProgress(currentProgress);
    updateNavigationAppearance(); // Update nav appearance after answering a question
}

function displayMistakes() {
    const contentArea = document.getElementById('content-area');
    const reviewArea = document.getElementById('review-mistakes-area');
    const mistakesList = document.getElementById('mistakes-list');

    if (!reviewArea || !mistakesList) {
        console.error("Review mistakes area or list element not found.");
        return;
    }

    if (contentArea) contentArea.style.display = 'none';
    reviewArea.style.display = 'block';
    mistakesList.innerHTML = '';

    const incorrectAnswers = getIncorrectAnswers();
    if (incorrectAnswers.length === 0) {
        mistakesList.innerHTML = '<li>No mistakes to review. Well done!</li>';
        return;
    }

    incorrectAnswers.forEach(q => {
        const listItem = document.createElement('li');
        listItem.style.borderBottom = '1px solid #eee';
        listItem.style.paddingBottom = '10px';
        listItem.style.marginBottom = '10px';
        listItem.innerHTML = `
            <strong>Question:</strong> ${q.question}<br>
            <strong>Your Answer:</strong> ${q.userAnswer}<br>
            <strong>Correct Answer:</strong> ${q.correctAnswer}
        `;
        mistakesList.appendChild(listItem);
    });
}

function updateNavigationAppearance() {
    const navUl = document.getElementById('topic-navigation');
    if (!navUl) return;

    const navItems = navUl.getElementsByTagName('li');
    for (let item of navItems) {
        if (item.id && item.id.startsWith('nav-')) { // Process only topic LIs
            // Extract topicName: "nav-lists" -> "Lists", "nav-list-comprehensions" -> "List Comprehensions"
            let topicNameKey = item.id.substring(4); // Remove "nav-"
            let topicName = topicNameKey.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()); // "list comprehensions" -> "List Comprehensions"
            
            // Handle specific known topic name discrepancies if any simple rule doesn't work
            if (topicNameKey === "list-comprehensions") topicName = "List Comprehensions";
            if (topicNameKey === "function-return-values") topicName = "Function Return Values";
            if (topicNameKey === "function-arguments") topicName = "Function Arguments";
            if (topicNameKey === "file-handling") topicName = "File Handling";
            if (topicNameKey === "exception-handling") topicName = "Exception Handling";
            if (topicNameKey === "regular-expressions") topicName = "Regular Expressions";


            const status = getTopicStatus(topicName);

            item.classList.remove('topic-completed', 'topic-has-mistakes', 'topic-started');

            if (status.hasContent === false && !status.started) { // No questions for this topic yet
                // Optionally, add a class like 'topic-no-content' or keep default
            } else if (status.completed) {
                item.classList.add('topic-completed');
            } else if (status.incorrectCount > 0) {
                item.classList.add('topic-has-mistakes');
            } else if (status.started) {
                item.classList.add('topic-started');
            }
        }
    }
}
// --- End UI Display Functions ---

// --- Initial Setup ---
document.addEventListener('DOMContentLoaded', () => {
    updateNavigationAppearance();
    // Optionally, display a default topic or welcome message
    // For now, let's default to showing the "Lists" topic or its first question
    const firstTopicLink = document.querySelector('#topic-navigation li a');
    if (firstTopicLink && firstTopicLink.onclick) {
        // A bit of a hack to trigger the onclick, ideally displayTopic would be called directly
        // displayTopic('Lists'); // More direct way
    } else {
        // Fallback if no topics are defined or selectable
        const contentArea = document.getElementById('content-area');
        if (contentArea) {
            contentArea.innerHTML = "<h2>Welcome!</h2><p>Select a topic to get started.</p>";
        }
    }
    // Default to showing the first topic if available, or a welcome message
    // This ensures the page isn't blank.
    // We can make 'Lists' the default.
    displayTopic('Lists'); 
});
// --- End Initial Setup ---

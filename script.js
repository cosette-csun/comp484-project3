// Cosette Espino
// COMP 484 - Timed Typing Test App

// Select the original HTML elements using DOM manipulation:
const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originText = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");


// Select additional elements for performance statistics:
const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#errors");
const highScoresList = document.querySelector("#high-scores");
const statusDisplay = document.querySelector("#status");


// Select elements for the Mistake Map:
const mistakeChart = document.querySelector("#mistake-chart");


// Select elements for the Ghost Typer:
const ghostSpeed = document.querySelector("#ghost-speed");
const playerProgress = document.querySelector("#player-progress");
const ghostProgress = document.querySelector("#ghost-progress");
const ghostStatus = document.querySelector("#ghost-status");


// Variables used to keep track of the typing test:

// The timer array stores minutes, seconds, hundredths,
// and the total number of elapsed hundredths.
let timer = [0, 0, 0, 0];

// Stores the interval so the timer can be stopped later.
let interval;

// Records the time when the user begins typing.
let startTime = 0;

// Boolean variables keep track of the current test state.
let timerRunning = false;
let testCompleted = false;

// Store the user's performance statistics.
let errors = 0;
let wpm = 0;

// Stores the previous input to avoid repeatedly counting
// an incorrect character that has already been entered.
let previousInput = "";

// An object that stores missed letters and their frequency.
// Example: { e: 3, t: 2, a: 1 }
let mistakeLetters = {};


// Array containing five different typing passages.
// These are original passages inspired by Sunrise on the Reaping.
const paragraphs = [

    "Even in a world determined to take everything from us, love remains something they can never truly destroy.",

    "The sun will rise again, but some mornings carry the weight of every person we have loved and lost.",

    "They wanted obedience, but beneath the silence lived a quiet rebellion that no amount of fear could extinguish.",

    "Some memories are too precious to surrender, even when remembering hurts more than forgetting ever could.",

    "Perhaps the cruelest part of surviving is having to live in a world without the people who made it beautiful."

];


// Retrieve previously saved scores from localStorage.
// JSON.parse converts the stored string back into an array.
// If there are no saved scores, an empty array is created.
let highScores = JSON.parse(
    localStorage.getItem("typingHighScores")
) || [];


// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(time) {

    // For example, 5 becomes 05.
    if (time <= 9) {
        time = "0" + time;
    }

    return time;
}


// Run a standard minute/second/hundredths timer:
function runTimer() {

    // Calculate the elapsed time using the current time.
    // Dividing milliseconds by 10 converts them to hundredths.
    timer[3] = Math.floor((Date.now() - startTime) / 10);

    // There are 6000 hundredths in one minute.
    timer[0] = Math.floor(timer[3] / 6000);

    // There are 100 hundredths in one second.
    // Modulo 60 keeps the seconds between 0 and 59.
    timer[1] = Math.floor(timer[3] / 100) % 60;

    // Modulo 100 keeps the hundredths between 0 and 99.
    timer[2] = timer[3] % 100;

    // Combine the three values into the timer format.
    let currentTime = leadingZero(timer[0]) + ":" +
                      leadingZero(timer[1]) + ":" +
                      leadingZero(timer[2]);

    // Update the timer displayed on the webpage.
    theTimer.textContent = currentTime;

    // Update the live typing speed and ghost race.
    calculateWPM();
    updateGhost();
}


// Match the text entered with the provided text on the page:
function spellCheck() {

    // Stop checking if the user has already finished.
    if (testCompleted) {
        return;
    }

    // Get the text entered by the user.
    let textEntered = testArea.value;

    // Get the original passage displayed on the webpage.
    let originalText = originText.textContent;

    // Get only the portion of the original text that
    // corresponds to the number of characters entered.
    let originTextMatch = originalText.substring(
        0, textEntered.length
    );

    // Check for newly entered mistakes.
    countErrors();

    // GREEN: The user has completed the entire passage.
    if (textEntered === originalText) {

        // Update the timer one final time before stopping it.
        runTimer();

        clearInterval(interval);

        timerRunning = false;
        testCompleted = true;

        // Change the border to green to indicate success.
        testWrapper.style.borderColor = "green";

        statusDisplay.textContent =
            "Great job! Test completed.";

        // Prevent the user from changing a completed test.
        testArea.readOnly = true;

        // Calculate the final typing speed.
        calculateWPM();

        // Determine whether the user beat the ghost.
        updateGhost();

        // Save the completed score to the leaderboard.
        saveScore();
    }

    // GREY: The typing area is empty.
    else if (textEntered.length === 0) {

        testWrapper.style.borderColor = "grey";

        statusDisplay.textContent = "Start typing!";
    }

    // BLUE: The user's input matches the original passage.
    else if (textEntered === originTextMatch) {

        testWrapper.style.borderColor = "#6489C5";

        statusDisplay.textContent = "Keep going!";
    }

    // ORANGE: The user has entered an incorrect character.
    else {

        testWrapper.style.borderColor = "#E95D0F";

        statusDisplay.textContent = "Check your typing!";
    }

    // Update the race whenever the user's input changes.
    updateGhost();
}


// Start the timer:
function start() {

    let textEnteredLength = testArea.value.length;

    // Start only when the user enters text and the timer
    // is not already running.
    if (textEnteredLength > 0 &&
        !timerRunning &&
        !testCompleted) {

        timerRunning = true;

        // Record the starting time in milliseconds.
        startTime = Date.now();

        // Run the timer function every 10 milliseconds.
        interval = setInterval(runTimer, 10);

        // Prevent changing the target speed during a race.
        ghostSpeed.disabled = true;
    }
}


// Reset everything:
function reset() {

    // Stop the current timer.
    clearInterval(interval);

    // Reset all timer and test variables.
    interval = null;
    timer = [0, 0, 0, 0];
    startTime = 0;
    timerRunning = false;
    testCompleted = false;

    // Reset the user's performance statistics.
    errors = 0;
    wpm = 0;
    previousInput = "";

    // Clear the textarea and allow typing again.
    testArea.value = "";
    testArea.readOnly = false;

    // Reset the statistics displayed on the webpage.
    theTimer.textContent = "00:00:00";
    wpmDisplay.textContent = "0";
    errorDisplay.textContent = "0";

    // Return the typing area to its original grey border.
    testWrapper.style.borderColor = "grey";

    statusDisplay.textContent = "Ready when you are.";

    // Clear the Mistake Map object and chart.
    mistakeLetters = {};
    displayMistakeMap();

    // Reset both Ghost Typer progress bars.
    playerProgress.style.width = "0%";
    ghostProgress.style.width = "0%";

    ghostStatus.textContent = "Ready to race?";

    // Allow the user to select a new difficulty.
    ghostSpeed.disabled = false;

    // Display a new random typing passage.
    randomParagraph();

    // Move the cursor back into the typing area.
    testArea.focus();
}


// Select a random paragraph:
function randomParagraph() {

    // Math.random generates a number between 0 and 1.
    // Multiplying by the array length creates a random index.
    let randomIndex = Math.floor(
        Math.random() * paragraphs.length
    );

    // Prevent the same paragraph from appearing twice in a row.
    while (paragraphs[randomIndex] === originText.textContent) {

        randomIndex = Math.floor(
            Math.random() * paragraphs.length
        );
    }

    // Replace the original passage with the selected paragraph.
    originText.textContent = paragraphs[randomIndex];
}


// Calculate words per minute:
function calculateWPM() {

    // Count the total characters currently entered.
    let totalCharacters = testArea.value.length;

    // Convert the timer's hundredths into seconds.
    let totalSeconds = timer[3] / 100;

    // Avoid dividing by zero before the timer begins.
    if (totalSeconds > 0) {

        // Standard WPM formula:
        // (Total Characters / 5) / (Total Seconds / 60)
        wpm = Math.round(
            (totalCharacters / 5) / (totalSeconds / 60)
        );

    } else {

        wpm = 0;
    }

    // Display the calculated WPM on the webpage.
    wpmDisplay.textContent = wpm;
}


// Count typing errors:
function countErrors() {

    let textEntered = testArea.value;
    let originalText = originText.textContent;

    // Compare each entered character with the corresponding
    // character in the original passage.
    for (let i = 0; i < textEntered.length; i++) {

        // Count a mistake only if the character is incorrect
        // and is different from the previous input.
        if (textEntered[i] !== originalText[i] &&
            textEntered[i] !== previousInput[i]) {

            errors++;

            // Get the letter that the user should have typed.
            // Convert it to lowercase so A and a are grouped.
            let missedLetter = originalText.charAt(i).toLowerCase();

            // Only include alphabetical letters in the chart.
            // Spaces and punctuation still count as errors.
            if (missedLetter >= "a" && missedLetter <= "z") {

                // Increase the count if the letter already exists.
                if (mistakeLetters[missedLetter]) {

                    mistakeLetters[missedLetter]++;

                } else {

                    // Add a new letter to the object.
                    mistakeLetters[missedLetter] = 1;
                }
            }
        }
    }

    // Save the current input for the next comparison.
    previousInput = textEntered;

    // Update the total error counter.
    errorDisplay.textContent = errors;

    // Update the Mistake Map with the latest mistakes.
    displayMistakeMap();
}


// Display the Mistake Map:
function displayMistakeMap() {

    // Clear the previous chart before creating a new one.
    mistakeChart.innerHTML = "";

    // Object.keys creates an array of the missed letters.
    let letters = Object.keys(mistakeLetters);

    // Display a message if no letters have been missed.
    if (letters.length === 0) {

        mistakeChart.innerHTML = "<p>No mistakes yet!</p>";

        return;
    }

    // Sort letters from the highest mistake count to the lowest.
    letters.sort(function(a, b) {

        return mistakeLetters[b] - mistakeLetters[a];
    });

    // The first letter has the highest number of mistakes.
    let highestCount = mistakeLetters[letters[0]];

    // Display a maximum of five frequently missed letters.
    for (let i = 0; i < letters.length && i < 5; i++) {

        let letter = letters[i];
        let count = mistakeLetters[letter];

        // Calculate the bar width relative to the highest count.
        // The most frequently missed letter receives a full bar.
        let percentage = (count / highestCount) * 100;

        // Create a container for one row of the chart.
        let row = document.createElement("div");
        row.className = "mistake-row";

        // Create the letter label.
        let label = document.createElement("span");
        label.textContent = letter.toUpperCase();

        // Create the background track for the bar.
        let track = document.createElement("div");
        track.className = "mistake-track";

        // Create the colored bar showing the mistake frequency.
        let bar = document.createElement("div");
        bar.className = "mistake-bar";
        bar.style.width = percentage + "%";

        // Create a label displaying the number of mistakes.
        let number = document.createElement("span");
        number.textContent = count;

        // Place the colored bar inside its background track.
        track.appendChild(bar);

        // Add the letter, bar, and number to the chart row.
        row.appendChild(label);
        row.appendChild(track);
        row.appendChild(number);

        // Add the completed row to the Mistake Map.
        mistakeChart.appendChild(row);
    }
}


// Update the Ghost Typer:
function updateGhost() {

    // Do not start the race before the user begins typing.
    if (!timerRunning && !testCompleted) {
        return;
    }

    // Get the original passage and its total length.
    let originalText = originText.textContent;
    let totalCharacters = originalText.length;

    // Convert the selected difficulty value into a number.
    let targetWPM = Number(ghostSpeed.value);

    // Convert elapsed hundredths into seconds.
    let totalSeconds = timer[3] / 100;

    // Count the correctly typed characters from the beginning
    // of the passage until the first incorrect character.
    let correctCharacters = 0;

    for (let i = 0; i < testArea.value.length; i++) {

        if (testArea.value[i] === originalText[i]) {

            correctCharacters++;

        } else {

            // Stop counting when a mistake is found.
            break;
        }
    }

    // Calculate the percentage of the passage completed
    // correctly by the user.
    let playerPercentage =
        (correctCharacters / totalCharacters) * 100;

    // Calculate how many characters the ghost would have typed.
    // One standard word is equal to five characters.
    // Dividing by 60 converts characters per minute to seconds.
    let ghostCharacters =
        (targetWPM * 5 / 60) * totalSeconds;

    // Calculate the ghost's completion percentage.
    let ghostPercentage =
        (ghostCharacters / totalCharacters) * 100;

    // Keep both progress bars between 0 and 100 percent.
    playerPercentage = Math.min(playerPercentage, 100);
    ghostPercentage = Math.min(ghostPercentage, 100);

    // Update the widths of both progress bars.
    playerProgress.style.width = playerPercentage + "%";
    ghostProgress.style.width = ghostPercentage + "%";

    // Calculate the number of seconds the ghost needs to finish.
    let ghostFinishTime =
        (totalCharacters / 5) / targetWPM * 60;

    // Determine the winner when the user completes the test.
    if (testCompleted) {

        if (totalSeconds < ghostFinishTime) {

            ghostStatus.textContent = "You beat the ghost!";

        } else if (totalSeconds > ghostFinishTime) {

            ghostStatus.textContent = "The ghost finished first!";

        } else {

            ghostStatus.textContent = "It's a tie!";
        }
    }

    // The ghost has finished, but the user is still typing.
    else if (ghostPercentage >= 100) {

        ghostStatus.textContent =
            "The ghost has finished. Keep going!";
    }

    // The user is currently ahead of the ghost.
    else if (playerPercentage > ghostPercentage) {

        ghostStatus.textContent = "You're ahead of the ghost!";
    }

    // The ghost is currently ahead of the user.
    else if (playerPercentage < ghostPercentage) {

        ghostStatus.textContent =
            "The ghost is ahead. Keep going!";
    }

    // Both competitors have the same progress.
    else {

        ghostStatus.textContent = "You're tied with the ghost!";
    }
}


// Save completed typing test scores:
function saveScore() {

    // Create an object containing the user's final results.
    let score = {

        time: theTimer.textContent,
        totalTime: timer[3],
        wpm: wpm,
        errors: errors

    };

    // Add the new score to the high scores array.
    highScores.push(score);

    // Sort the array from the fastest time to the slowest.
    highScores.sort(function(a, b) {

        return a.totalTime - b.totalTime;
    });

    // Keep only the three fastest scores.
    highScores = highScores.slice(0, 3);

    // localStorage can only store strings.
    // JSON.stringify converts the array into a string.
    localStorage.setItem(
        "typingHighScores",
        JSON.stringify(highScores)
    );

    // Refresh the leaderboard with the updated scores.
    displayScores();
}


// Display the top three fastest scores:
function displayScores() {

    // Clear the existing leaderboard.
    highScoresList.innerHTML = "";

    // Display a message if there are no saved scores.
    if (highScores.length === 0) {

        highScoresList.innerHTML = "<li>No scores yet.</li>";

    } else {

        // Loop through each saved score.
        for (let i = 0; i < highScores.length; i++) {

            // Create a new list item using DOM manipulation.
            let listItem = document.createElement("li");

            // Combine the time, WPM, and error count.
            listItem.textContent = highScores[i].time +
                " | " + highScores[i].wpm + " WPM" +
                " | " + highScores[i].errors + " errors";

            // Add the list item to the leaderboard.
            highScoresList.appendChild(listItem);
        }
    }
}


// Event listeners for keyboard input and the reset button:

// Start the timer when the user begins entering text.
testArea.addEventListener("input", start);

// Check typing accuracy whenever the textarea changes.
testArea.addEventListener("input", spellCheck);

// Reset the test when the Start Over button is clicked.
resetButton.addEventListener("click", reset);

// Prevent pasting so the typing competition remains fair.
testArea.addEventListener("paste", function(event) {

    event.preventDefault();

    statusDisplay.textContent =
        "Please type the passage instead of pasting.";
});


// Initialize the application when the webpage loads:

// Display a random paragraph.
randomParagraph();

// Display previously saved high scores.
displayScores();

// Display the initial empty Mistake Map.
displayMistakeMap();

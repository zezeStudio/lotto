document.addEventListener('DOMContentLoaded', () => {
    // --- 유틸리티 함수 ---
    const delay = ms => new Promise(res => setTimeout(res, ms));

    // DOM 요소 캐싱
    const drawButton = document.getElementById('draw-button');
    const drawCountInput = document.getElementById('draw-count'); // 추천 개수 입력
    const simulateButton = document.getElementById('simulate-button');
    const simulationCountInput = document.getElementById('simulation-count');
    const resultsContainer = document.getElementById('results');
    const recentResultsList = document.getElementById('recent-results-list');
    const clearHistoryButton = document.getElementById('clear-history-button');

    const winningNumberForm = document.getElementById('winning-number-form');
    const winningMainNumberInputs = document.querySelectorAll('.winning-lotto-number.main');
    const winningBonusNumberInput = document.getElementById('winning-bonus-number');
    const winningRoundInput = document.getElementById('winning-round');
    const checkAllButton = document.getElementById('check-all-button');

    const simulationResultsDisplay = document.getElementById('simulation-results-display');
    const top6NumbersContainer = document.getElementById('top-6-numbers');
    const recommendedCombinationsContainer = document.getElementById('recommended-combinations');
    const statsDisplayContainer = document.getElementById('stats-display');
    
    // 앱에서 생성된 번호들을 저장할 글로벌 변수 (checkAllButton에서 활용)
    let lastRecommendedNumberSets = [];
    let top6FromSim = null;
    let combinationsFromSim = null;

    // --- 유틸리티 함수 계속 ---
    function getColorClass(number) {
        if (number >= 1 && number <= 10) return 'color-yellow';
        if (number >= 11 && number <= 20) return 'color-blue';
        if (number >= 21 && number <= 30) return 'color-red';
        if (number >= 31 && number <= 40) return 'color-gray';
        return 'color-green';
    }

    function renderBall(number, isBonus = false, isMatched = false) {
        const ball = document.createElement('div');
        ball.className = `ball ${getColorClass(number)}`;
        if (isBonus) ball.classList.add('bonus');
        if (isMatched) ball.classList.add('matched');
        ball.textContent = number;
        return ball;
    }

    function shuffleArray(array) {
        const newArray = [...array]; 
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }
    
    function generateTicket() {
        const numbers = Array.from({ length: 45 }, (_, i) => i + 1);
        const shuffled = shuffleArray(numbers);
        return shuffled.slice(0, 6).sort((a, b) => a - b);
    }
    
    function handleNumberInput(e) {
        const currentInput = e.target;
        let value = currentInput.value;
        if (value) {
            value = parseInt(value, 10);
            if (value > 45) currentInput.value = 45;
            else if (value < 1) currentInput.value = '';
        }
    }
    
    function checkDuplicateOnBlur(e) {
        const currentInput = e.target;
        const currentValue = parseInt(currentInput.value, 10);
        if (isNaN(currentValue)) return;
        const allWinningNumberInputs = [...winningMainNumberInputs, winningBonusNumberInput];
        const otherValues = allWinningNumberInputs
            .filter(inp => inp !== currentInput)
            .map(inp => parseInt(inp.value, 10))
            .filter(val => !isNaN(val));
        if (otherValues.includes(currentValue)) {
            alert(`중복된 번호입니다. 다른 번호를 입력해주세요.`);
            currentInput.value = '';
        }
    }

    document.querySelectorAll('.winning-lotto-number').forEach(input => {
        input.addEventListener('input', handleNumberInput);
        input.addEventListener('change', checkDuplicateOnBlur);
    });

    // --- 통계 및 기록 관련 함수 ---
    function updateStats() {
        const history = JSON.parse(localStorage.getItem('lottoResults')) || [];
        const rankCounts = { '1등': 0, '2등': 0, '3등': 0, '4등': 0, '5등': 0 };
        let totalDraws = 0;
        let totalChecked = 0;

        history.forEach(item => {
            if (item.type === 'draw') {
                totalDraws++;
            }
            if (item.type === 'checked_result') {
                totalChecked++;
                if (rankCounts.hasOwnProperty(item.rank)) {
                    rankCounts[item.rank]++;
                }
            }
        });

        statsDisplayContainer.innerHTML = `
            <p><strong>총 추천 횟수:</strong> ${totalDraws}회</p>
            <p><strong>총 당첨 확인 횟수:</strong> ${totalChecked}회</p>
            <p><strong>당첨 횟수:</strong> 
                1등: ${rankCounts['1등']}회, 2등: ${rankCounts['2등']}회, 3등: ${rankCounts['3등']}회, 4등: ${rankCounts['4등']}회, 5등: ${rankCounts['5등']}회
            </p>
        `;
    }

    function saveHistory(item) {
        const history = JSON.parse(localStorage.getItem('lottoResults')) || [];
        history.unshift(item);
        localStorage.setItem('lottoResults', JSON.stringify(history));
        loadAndDisplayHistory();
    }

    function loadAndDisplayHistory() {
        const history = JSON.parse(localStorage.getItem('lottoResults')) || [];
        recentResultsList.innerHTML = '';
        if (history.length === 0) {
            recentResultsList.innerHTML = '<li>기록이 없습니다.</li>';
        } else {
            history.forEach(item => {
                const li = document.createElement('li');
                if (item.type === 'draw') {
                    li.innerHTML = `
                        <div class="history-item-header">단순 추천 번호</div>
                        <div class="history-item-body">
                            ${item.numbers.map(num => renderBall(num).outerHTML).join('')}
                        </div>
                    `;
                } else if (item.type === 'checked_result') {
                     const mainMatches = item.mainMatches || [];
                     let matchText = '';
                     if (mainMatches.length > 0) {
                         matchText += ` (${mainMatches.length}개 일치: ${mainMatches.join(', ')})`;
                     }
                     if (item.bonusMatchNumber) {
                         matchText += ` + 보너스 ${item.bonusMatchNumber}`;
                     }
                     li.innerHTML = `
                        <div class="history-item-header">
                            ${item.round}회차 <span class="rank">${item.rank}</span> (${item.source})
                            <span class="match-details">${matchText}</span>
                        </div>
                        <div class="history-item-body">
                            <span class="history-label">추첨 번호:</span>
                            ${item.ticketNumbers.map(num => renderBall(num, false, mainMatches.includes(num)).outerHTML).join('')}
                        </div>
                    `;
                } else if (item.type === 'simulation_summary') {
                     li.innerHTML = `
                        <div class="history-item-header">${item.count}회 시뮬레이션 빈도 요약</div>
                        <div class="simulation-summary-body full">
                            ${Object.entries(item.frequency)
                                .sort(([, a], [, b]) => b - a)
                                .map(([num, freq]) => `<div class="summary-item"><span class="summary-num">${num}</span>: <span class="summary-freq">${freq}회</span></div>`)
                                .join('')}
                        </div>
                    `;
                }
                recentResultsList.appendChild(li);
            });
        }
        updateStats();
    }

    if (clearHistoryButton) {
        clearHistoryButton.addEventListener('click', () => {
            if (confirm('정말로 모든 기록을 삭제하시겠습니까?')) {
                localStorage.removeItem('lottoResults');
                loadAndDisplayHistory();
                alert('모든 기록이 삭제되었습니다.');
            }
        });
    }

    // --- 당첨 확인 로직 ---
    function checkWinning(ticketNumbers, winningMainNumbers, winningBonusNumber) {
        const mainMatches = ticketNumbers.filter(num => winningMainNumbers.includes(num));
        const bonusMatch = ticketNumbers.includes(winningBonusNumber);
        let rank = '낙첨';
        let bonusMatchNumber = null;
        if (mainMatches.length === 6) {
            rank = '1등';
        } else if (mainMatches.length === 5 && bonusMatch) {
            rank = '2등';
            bonusMatchNumber = winningBonusNumber;
        } else if (mainMatches.length === 5) {
            rank = '3등';
        } else if (mainMatches.length === 4) {
            rank = '4등';
        } else if (mainMatches.length === 3) {
            rank = '5등';
        }
        return { rank, mainMatches, bonusMatchNumber };
    }
    
    function validateWinningNumbersForm() {
        const winningMainNumbers = Array.from(winningMainNumberInputs).map(input => parseInt(input.value, 10));
        const winningBonusNumber = parseInt(winningBonusNumberInput.value, 10);
        const round = winningRoundInput.value;
        if (!round || winningMainNumbers.some(isNaN) || isNaN(winningBonusNumber)) {
            alert('회차, 당첨 번호 6개, 보너스 번호 1개를 모두 입력해주세요.'); return null;
        }
        if (new Set([...winningMainNumbers, winningBonusNumber]).size !== 7) {
            alert('중복되지 않는 당첨 번호 6개와 보너스 번호 1개를 입력해주세요.'); return null;
        }
        return { winningMainNumbers, winningBonusNumber, round };
    }

    // --- 이벤트 리스너 ---
    if (drawButton) {
        drawButton.addEventListener('click', async () => {
            const count = parseInt(drawCountInput.value, 10) || 1;
            if (count < 1 || count > 10) {
                alert('추천 개수는 1에서 10 사이로 입력해주세요.');
                return;
            }

            drawButton.disabled = true;
            resultsContainer.innerHTML = '';
            lastRecommendedNumberSets = []; // 추천 번호 목록 초기화

            for (let i = 0; i < count; i++) {
                const ticketNumbers = generateTicket();
                lastRecommendedNumberSets.push(ticketNumbers); // 전역 변수에 저장
                saveHistory({ type: 'draw', numbers: ticketNumbers }); // 각 세트를 개별 기록으로 저장

                const combinationRow = document.createElement('div');
                combinationRow.className = 'recommended-combination-row';
                ticketNumbers.forEach(num => {
                    const ball = renderBall(num);
                    ball.style.animation = 'none';
                    ball.style.opacity = '1';
                    ball.style.transform = 'scale(1)';
                    combinationRow.appendChild(ball);
                });
                resultsContainer.appendChild(combinationRow);
            }
            
            drawButton.disabled = false;
        });
    }

    if (simulateButton) {
        simulateButton.addEventListener('click', async () => {
            const count = parseInt(simulationCountInput.value, 10);
            if (isNaN(count) || count <= 0) {
                alert('유효한 시뮬레이션 횟수를 입력해주세요.');
                return;
            }
            simulateButton.disabled = true;
            drawButton.disabled = true;
            try {
                top6NumbersContainer.innerHTML = '';
                recommendedCombinationsContainer.innerHTML = '';
                simulationResultsDisplay.style.display = 'none';
                const frequency = {};
                for (let i = 1; i <= 45; i++) frequency[i] = 0;
                for (let i = 0; i < count; i++) {
                    const ticket = generateTicket();
                    ticket.forEach(num => frequency[num]++);
                }
                const sortedFrequency = Object.entries(frequency).sort(([, a], [, b]) => b - a);
                top6FromSim = sortedFrequency.slice(0, 6).map(([num]) => parseInt(num)).sort((a,b) => a-b);
                top6NumbersContainer.innerHTML = '';
                top6FromSim.forEach(num => top6NumbersContainer.appendChild(renderBall(num)));
                const top15Numbers = sortedFrequency.slice(0, 15).map(([num]) => parseInt(num));
                recommendedCombinationsContainer.innerHTML = '';
                combinationsFromSim = [];
                for (let i = 0; i < 5; i++) {
                    const combination = shuffleArray(top15Numbers).slice(0, 6).sort((a, b) => a - b);
                    combinationsFromSim.push(combination);
                    const combinationRow = document.createElement('div');
                    combinationRow.className = 'recommended-combination-row';
                    combination.forEach(num => combinationRow.appendChild(renderBall(num)));
                    recommendedCombinationsContainer.appendChild(combinationRow);
                }
                simulationResultsDisplay.style.display = 'block';
                saveHistory({ type: 'simulation_summary', count: count, frequency: frequency });
                alert(`총 ${count}건의 시뮬레이션이 완료되었습니다.`);
            } catch (error) {
                console.error("시뮬레이션 중 오류 발생:", error);
                alert("시뮬레이션 중 오류가 발생했습니다.");
            } finally {
                simulateButton.disabled = false;
                drawButton.disabled = false;
            }
        });
    }

    if (checkAllButton) {
        checkAllButton.addEventListener('click', () => {
            const validationResult = validateWinningNumbersForm();
            if (!validationResult) return;
            const { winningMainNumbers, winningBonusNumber, round } = validationResult;
            let checkedCount = 0;
            if (lastRecommendedNumberSets && lastRecommendedNumberSets.length > 0) {
                lastRecommendedNumberSets.forEach((ticket, index) => {
                    const { rank, mainMatches, bonusMatchNumber } = checkWinning(ticket, winningMainNumbers, winningBonusNumber);
                    saveHistory({ type: 'checked_result', source: `추천 ${index + 1}`, round: round, ticketNumbers: ticket, winningNumbers: winningMainNumbers, winningBonus: winningBonusNumber, rank: rank, mainMatches: mainMatches, bonusMatchNumber: bonusMatchNumber });
                    checkedCount++;
                });
            }
            if (top6FromSim) {
                const { rank, mainMatches, bonusMatchNumber } = checkWinning(top6FromSim, winningMainNumbers, winningBonusNumber);
                saveHistory({ type: 'checked_result', source: '시뮬레이션 상위 6', round: round, ticketNumbers: top6FromSim, winningNumbers: winningMainNumbers, winningBonus: winningBonusNumber, rank: rank, mainMatches: mainMatches, bonusMatchNumber: bonusMatchNumber });
                checkedCount++;
            }
            if (combinationsFromSim) {
                combinationsFromSim.forEach((combo, index) => {
                    const { rank, mainMatches, bonusMatchNumber } = checkWinning(combo, winningMainNumbers, winningBonusNumber);
                    saveHistory({ type: 'checked_result', source: `조합 추천 ${index + 1}`, round: round, ticketNumbers: combo, winningNumbers: winningMainNumbers, winningBonus: winningBonusNumber, rank: rank, mainMatches: mainMatches, bonusMatchNumber: bonusMatchNumber });
                    checkedCount++;
                });
            }
            if (checkedCount > 0) {
                alert(`${checkedCount}개 세트의 당첨 확인이 완료되었습니다. 기록을 확인하세요.`);
            } else {
                alert('먼저 "번호 추천" 또는 "시뮬레이션" 버튼을 눌러 번호를 생성해주세요.');
            }
        });
    }

    // 초기 로드
    loadAndDisplayHistory();
});

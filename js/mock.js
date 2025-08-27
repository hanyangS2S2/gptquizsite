/**
 * Mock API implementation for development without backend
 * Provides realistic quiz data and user interactions for testing
 */

export class MockAPI {
  constructor() {
    this.gameId = this.generateULID();
    this.currentGame = null;
    this.userProfile = this.generateMockProfile();
    this.questionBank = this.initializeQuestionBank();
    this.extendQuestionBank(this.questionBank);
    this.extendQuestionBankExtra(this.questionBank);
  }

  /**
   * Create a new quiz
   */
  async createQuiz(options) {
    console.log('Mock API: Creating quiz with options:', options);
    
    // Simulate API delay
    await this.delay(500);
    
    const count = Math.min(options.count || 10, 20); // Cap at 20 questions
    const difficulty = options.difficulty || 'mixed';
    const subject = options.subject || 'mixed';
    
    // Generate questions based on difficulty and subject
    const questions = this.generateQuestions(count, difficulty, subject);
    
    this.currentGame = {
      gameId: this.generateULID(),
      questions,
      answers: [],
      score: 0,
      startTime: new Date().toISOString(),
      difficulty: difficulty,
      subject: subject,
      count: count
    };
    
    return {
      gameId: this.currentGame.gameId,
      questions: questions,
      createdAt: this.currentGame.startTime
    };
  }

  /**
   * Submit an answer for a quiz question
   */
  async submitAnswer(data) {
    console.log('Mock API: Submitting answer:', data);
    
    // Simulate API delay
    await this.delay(300);
    
    if (!this.currentGame) {
      throw new Error('No active game found');
    }
    
    const { gameId, questionIndex, choice } = data;
    
    if (gameId !== this.currentGame.gameId) {
      throw new Error('Invalid game ID');
    }
    
    if (questionIndex < 0 || questionIndex >= this.currentGame.questions.length) {
      throw new Error('Invalid question index');
    }
    
    const question = this.currentGame.questions[questionIndex];
    const isCorrect = choice === question.correct_index;
    
    // Record the answer
    const answer = {
      questionIndex,
      choice,
      isCorrect,
      timestamp: new Date().toISOString()
    };
    
    this.currentGame.answers.push(answer);
    
    if (isCorrect) {
      this.currentGame.score++;
    }
    
    // Determine if this is the last question
    const nextIndex = questionIndex + 1;
    const finished = nextIndex >= this.currentGame.questions.length;
    
    return {
      isCorrect,
      correctIndex: question.correct_index,
      explanation: question.explanation,
      nextIndex: finished ? null : nextIndex,
      finished
    };
  }

  /**
   * Finish a quiz and get final results
   */
  async finishQuiz(data) {
    console.log('Mock API: Finishing quiz:', data);
    
    // Simulate API delay
    await this.delay(400);
    
    if (!this.currentGame) {
      throw new Error('No active game found');
    }
    
    const { gameId } = data;
    
    if (gameId !== this.currentGame.gameId) {
      throw new Error('Invalid game ID');
    }
    
    const endTime = new Date().toISOString();
    const startTime = new Date(this.currentGame.startTime);
    const durationSec = Math.floor((new Date(endTime) - startTime) / 1000);
    
    const result = {
      score: this.currentGame.score,
      total: this.currentGame.questions.length,
      durationSec,
      finishedAt: endTime
    };
    
    // Update user profile
    this.updateUserProfile(result);
    
    return result;
  }

  /**
   * Get user profile and statistics
   */
  async getUserProfile() {
    console.log('Mock API: Getting user profile');
    
    // Simulate API delay
    await this.delay(600);
    
    return { ...this.userProfile };
  }

  /**
   * Generate questions based on count, difficulty, and subject
   */
  // 🔧 중복 없이 추출: 카테고리/난이도에 맞는 전체 풀을 만든 뒤 셔플하고 앞에서 N개 사용
  generateQuestions(count, difficulty, subject = 'mixed') {
    const categories = subject === 'mixed'
      ? ['Science', 'History', 'Geography', 'Culture', 'Sports', 'Technology']
      : [subject];

    const diffs = difficulty === 'mixed'
      ? ['easy', 'med', 'hard']
      : [difficulty];

    // 후보 풀 만들기
    const pool = [];
    for (const cat of categories) {
      const catBank = this.questionBank[cat] || {};
      for (const d of diffs) {
        const arr = catBank[d] || [];
        for (const q of arr) {
          // 질문 고유키로 중복 식별 (질문 + 보기 조합)
          const key = `${q.question}||${q.choices.join('||')}`;
          pool.push({ ...q, category: cat, difficulty: d, _key: key });
        }
      }
      // 난이도에 해당 질문이 아무것도 없을 때는 해당 카테고리의 전체 난이도에서 보충
      if (diffs.length === 1 && (!catBank[diffs[0]] || catBank[diffs[0]].length === 0)) {
        const all = [
          ...(catBank.easy || []),
          ...(catBank.med || []),
          ...(catBank.hard || [])
        ].map(q => ({ ...q, category: cat, difficulty: 'mixed-any', _key: `${q.question}||${q.choices.join('||')}` }));
        pool.push(...all);
      }
    }

    // 고유키 기준으로 중복 제거
    const seen = new Set();
    const uniquePool = [];
    for (const item of pool) {
      if (!seen.has(item._key)) {
        seen.add(item._key);
        uniquePool.push(item);
      }
    }

    // 셔플 후 앞에서 count개 선택 (인접 중복 방지 로직도 포함)
    this.shuffleArray(uniquePool);
    const picked = [];
    for (const q of uniquePool) {
      const last = picked[picked.length - 1];
      if (!last || last._key !== q._key) {
        picked.push(q);
      }
      if (picked.length >= count) break;
    }

    // 만약 유니크 개수가 부족하면: 다시 한 번 셔플하여 "바로 앞 문제와만" 다르게 채움
    // (절대 중복을 원치 않으면 이 블록을 제거하세요)
    while (picked.length < count && uniquePool.length > 0) {
      this.shuffleArray(uniquePool);
      for (const q of uniquePool) {
        const last = picked[picked.length - 1];
        if (!last || last._key !== q._key) {
          picked.push(q);
          break;
        }
      }
      if (picked.length >= count) break;
    }

    // 내부키 제거
    return picked.map(({ _key, ...rest }) => rest);
  }

  // 🔧 Fisher–Yates 셔플
  shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  /**
   * Get a question by category and difficulty
   */
  getQuestionByCategory(category, difficulty) {
    const categoryQuestions = this.questionBank[category];
    const difficultyQuestions = categoryQuestions[difficulty];
    
    if (!difficultyQuestions || difficultyQuestions.length === 0) {
      // Fallback to any difficulty if specific one not available
      const allQuestions = [
        ...categoryQuestions.easy,
        ...categoryQuestions.med,
        ...categoryQuestions.hard
      ];
      const question = allQuestions[Math.floor(Math.random() * allQuestions.length)];
      return { ...question, category, difficulty };
    }
    
    const question = difficultyQuestions[Math.floor(Math.random() * difficultyQuestions.length)];
    return { ...question, category, difficulty };
  }

  /**
   * Initialize question bank with sample questions
   */
  initializeQuestionBank() {
    return {
      Science: {
        easy: [
          {
            question: "What is the chemical symbol for water?",
            choices: ["H2O", "CO2", "NaCl", "O2"],
            correct_index: 0,
            explanation: "Water is composed of two hydrogen atoms and one oxygen atom, hence H2O.",
            source: "Basic Chemistry"
          },
          {
            question: "How many bones are in an adult human body?",
            choices: ["206", "186", "226", "196"],
            correct_index: 0,
            explanation: "An adult human skeleton has 206 bones, though babies are born with about 270 bones that fuse together as they grow.",
            source: "Human Anatomy"
          }
        ],
        med: [
          {
            question: "What is the powerhouse of the cell?",
            choices: ["Nucleus", "Mitochondria", "Ribosome", "Endoplasmic Reticulum"],
            correct_index: 1,
            explanation: "Mitochondria are called the powerhouse of the cell because they produce ATP, the cell's main energy currency.",
            source: "Cell Biology"
          },
          {
            question: "What is the speed of light in a vacuum?",
            choices: ["299,792,458 m/s", "300,000,000 m/s", "186,000 miles/s", "All of the above"],
            correct_index: 0,
            explanation: "The speed of light in a vacuum is exactly 299,792,458 meters per second, which is approximately 300,000 km/s or 186,000 miles per second.",
            source: "Physics"
          }
        ],
        hard: [
          {
            question: "What is the name of the theoretical boundary around a black hole beyond which no information can escape?",
            choices: ["Photon Sphere", "Event Horizon", "Schwarzschild Radius", "Singularity"],
            correct_index: 1,
            explanation: "The event horizon is the boundary around a black hole beyond which nothing, not even light, can escape.",
            source: "Astrophysics"
          }
        ]
      },
      History: {
        easy: [
          {
            question: "In which year did World War II end?",
            choices: ["1944", "1945", "1946", "1947"],
            correct_index: 1,
            explanation: "World War II ended in 1945 with the surrender of Japan in September, following Germany's surrender in May.",
            source: "Modern History"
          },
          {
            question: "Who was the first President of the United States?",
            choices: ["Thomas Jefferson", "John Adams", "George Washington", "Benjamin Franklin"],
            correct_index: 2,
            explanation: "George Washington served as the first President of the United States from 1789 to 1797.",
            source: "American History"
          }
        ],
        med: [
          {
            question: "The ancient city of Carthage was located in present-day which country?",
            choices: ["Libya", "Tunisia", "Algeria", "Morocco"],
            correct_index: 1,
            explanation: "Ancient Carthage was located near present-day Tunis in Tunisia, on the coast of North Africa.",
            source: "Ancient History"
          }
        ],
        hard: [
          {
            question: "The Treaty of Westphalia in 1648 ended which major European conflict?",
            choices: ["Hundred Years' War", "Thirty Years' War", "War of Spanish Succession", "Seven Years' War"],
            correct_index: 1,
            explanation: "The Peace of Westphalia in 1648 ended the Thirty Years' War and established the principle of state sovereignty.",
            source: "European History"
          }
        ]
      },
      Geography: {
        easy: [
          {
            question: "What is the capital of Australia?",
            choices: ["Sydney", "Melbourne", "Canberra", "Perth"],
            correct_index: 2,
            explanation: "Canberra is the capital city of Australia, located between Sydney and Melbourne.",
            source: "World Geography"
          },
          {
            question: "Which is the longest river in the world?",
            choices: ["Amazon River", "Nile River", "Mississippi River", "Yangtze River"],
            correct_index: 1,
            explanation: "The Nile River is generally considered the longest river in the world at approximately 6,650 kilometers (4,130 miles).",
            source: "Physical Geography"
          }
        ],
        med: [
          {
            question: "Which country has the most time zones?",
            choices: ["Russia", "United States", "China", "France"],
            correct_index: 3,
            explanation: "France has the most time zones of any country with 12, due to its overseas territories scattered across the globe.",
            source: "World Geography"
          }
        ],
        hard: [
          {
            question: "What is the name of the deepest point in Earth's oceans?",
            choices: ["Puerto Rico Trench", "Challenger Deep", "Java Trench", "Mariana Trench"],
            correct_index: 1,
            explanation: "Challenger Deep, located in the Mariana Trench, is the deepest known point in Earth's oceans at approximately 11,000 meters deep.",
            source: "Oceanography"
          }
        ]
      },
      Culture: {
        easy: [
          {
            question: "Which artist painted the Mona Lisa?",
            choices: ["Vincent van Gogh", "Pablo Picasso", "Leonardo da Vinci", "Michelangelo"],
            correct_index: 2,
            explanation: "The Mona Lisa was painted by Leonardo da Vinci between 1503 and 1519.",
            source: "Art History"
          }
        ],
        med: [
          {
            question: "In Greek mythology, who is the king of the gods?",
            choices: ["Apollo", "Poseidon", "Hades", "Zeus"],
            correct_index: 3,
            explanation: "Zeus is the king of the gods in Greek mythology, ruling from Mount Olympus.",
            source: "Mythology"
          }
        ],
        hard: [
          {
            question: "Which composer wrote 'The Four Seasons'?",
            choices: ["Johann Sebastian Bach", "Wolfgang Amadeus Mozart", "Antonio Vivaldi", "Ludwig van Beethoven"],
            correct_index: 2,
            explanation: "Antonio Vivaldi composed 'The Four Seasons', a set of four violin concertos, around 1725.",
            source: "Classical Music"
          }
        ]
      },
      Sports: {
        easy: [
          {
            question: "How many players are on a basketball team on the court at one time?",
            choices: ["4", "5", "6", "7"],
            correct_index: 1,
            explanation: "Each basketball team has 5 players on the court at any given time during play.",
            source: "Sports Rules"
          }
        ],
        med: [
          {
            question: "In which sport would you perform a slam dunk?",
            choices: ["Volleyball", "Tennis", "Basketball", "Badminton"],
            correct_index: 2,
            explanation: "A slam dunk is a basketball shot where a player jumps and forcefully puts the ball through the hoop.",
            source: "Sports Terminology"
          }
        ],
        hard: [
          {
            question: "Which country has won the most FIFA World Cups?",
            choices: ["Germany", "Argentina", "Brazil", "Italy"],
            correct_index: 2,
            explanation: "Brazil has won the FIFA World Cup 5 times (1958, 1962, 1970, 1994, 2002), more than any other country.",
            source: "Football/Soccer History"
          }
        ]
      },
      Technology: {
        easy: [
          {
            question: "What does 'WWW' stand for?",
            choices: ["World Wide Web", "World Wide Wait", "World Wide Workshop", "World Wide Warehouse"],
            correct_index: 0,
            explanation: "WWW stands for World Wide Web, the system of interconnected documents accessible via the Internet.",
            source: "Computer Science"
          }
        ],
        med: [
          {
            question: "Who is considered the founder of Microsoft?",
            choices: ["Steve Jobs", "Bill Gates", "Mark Zuckerberg", "Larry Page"],
            correct_index: 1,
            explanation: "Bill Gates co-founded Microsoft with Paul Allen in 1975.",
            source: "Technology History"
          }
        ],
        hard: [
          {
            question: "What does 'AI' stand for in computer science?",
            choices: ["Automated Intelligence", "Artificial Intelligence", "Advanced Integration", "Applied Intelligence"],
            correct_index: 1,
            explanation: "AI stands for Artificial Intelligence, the simulation of human intelligence in machines.",
            source: "Computer Science"
          }
        ]
      }
    };
  }

  // mock.js - replace extendQuestionBank with this version
extendQuestionBank(bank) {
  // === Science: +10 (easy 4 / med 3 / hard 3) ===
  bank.Science.easy.push(
    {
      question: "At sea level, what is the boiling point of water?",
      choices: ["90°C", "100°C", "212°C", "0°C"],
      correct_index: 1,
      explanation: "At standard atmospheric pressure, water boils at 100°C.",
      source: "Basic Physics"
    },
    {
      question: "How many chambers does the human heart have?",
      choices: ["2", "3", "4", "5"],
      correct_index: 2,
      explanation: "The human heart has four chambers: left/right atria and left/right ventricles.",
      source: "Human Anatomy"
    },
    {
      question: "Which gas is the most abundant in Earth's atmosphere?",
      choices: ["Oxygen", "Nitrogen", "Carbon dioxide", "Argon"],
      correct_index: 1,
      explanation: "About 78% of Earth's atmosphere is nitrogen.",
      source: "Earth Science"
    },
    {
      question: "What is the SI unit of force?",
      choices: ["Joule", "Newton", "Watt", "Pascal"],
      correct_index: 1,
      explanation: "The SI unit of force is the newton (N).",
      source: "SI Units"
    }
  );
  bank.Science.med.push(
    {
      question: "Which organ produces the hormone insulin?",
      choices: ["Liver", "Pancreas", "Stomach", "Spleen"],
      correct_index: 1,
      explanation: "Insulin is secreted by the pancreas (β-cells of the islets of Langerhans).",
      source: "Physiology"
    },
    {
      question: "In DNA, adenine (A) pairs with which base?",
      choices: ["Uracil (U)", "Cytosine (C)", "Thymine (T)", "Guanine (G)"],
      correct_index: 2,
      explanation: "In DNA, bases pair complementarily as A–T and C–G.",
      source: "Molecular Biology"
    },
    {
      question: "Photosynthesis primarily consumes which gas?",
      choices: ["Nitrogen", "Carbon dioxide", "Methane", "Ozone"],
      correct_index: 1,
      explanation: "Photosynthesis consumes atmospheric CO₂ to synthesize organic molecules.",
      source: "Botany"
    }
  );
  bank.Science.hard.push(
    {
      question: "Which statement best describes the second law of thermodynamics?",
      choices: [
        "Entropy of an isolated system never decreases",
        "Energy cannot be created or destroyed",
        "Every action has an equal and opposite reaction",
        "Objects fall at the same rate in vacuum"
      ],
      correct_index: 0,
      explanation: "In an isolated system, entropy does not decrease and tends to increase.",
      source: "Thermodynamics"
    },
    {
      question: "CRISPR-Cas9 is primarily used for what?",
      choices: ["Protein folding", "Gene editing", "PCR amplification", "DNA sequencing"],
      correct_index: 1,
      explanation: "CRISPR-Cas9 is a key tool for genome editing.",
      source: "Genetics"
    },
    {
      question: "The Higgs boson is associated with which phenomenon?",
      choices: [
        "Strong nuclear force mediation",
        "Mass via the Higgs field",
        "Dark matter detection",
        "Quantum entanglement"
      ],
      correct_index: 1,
      explanation: "It relates to how particles acquire mass via interactions with the Higgs field.",
      source: "Particle Physics"
    }
  );

  // === History: +10 ===
  bank.History.easy.push(
    {
      question: "The Great Wall is located in which country?",
      choices: ["India", "China", "Mongolia", "Japan"],
      correct_index: 1,
      explanation: "The Great Wall is in China.",
      source: "World History"
    },
    {
      question: "The pyramids at Giza are in which country?",
      choices: ["Mexico", "Greece", "Egypt", "Iraq"],
      correct_index: 2,
      explanation: "The pyramids at Giza are in Egypt.",
      source: "Ancient History"
    },
    {
      question: "Which ancient civilization developed cuneiform writing?",
      choices: ["Egyptians", "Greeks", "Sumerians", "Romans"],
      correct_index: 2,
      explanation: "Cuneiform was used by the Sumerians.",
      source: "Ancient Mesopotamia"
    },
    {
      question: "The Renaissance began in which country?",
      choices: ["France", "Italy", "Germany", "England"],
      correct_index: 1,
      explanation: "The Renaissance began in Italy.",
      source: "European History"
    }
  );
  bank.History.med.push(
    {
      question: "In which year was the Magna Carta signed?",
      choices: ["1066", "1215", "1492", "1776"],
      correct_index: 1,
      explanation: "The Magna Carta was signed in 1215.",
      source: "Medieval History"
    },
    {
      question: "Constantinople fell to the Ottomans in which year?",
      choices: ["1204", "1453", "1683", "1918"],
      correct_index: 1,
      explanation: "The Ottoman Empire captured Constantinople in 1453.",
      source: "Early Modern History"
    },
    {
      question: "Who was the first emperor of Rome?",
      choices: ["Julius Caesar", "Augustus", "Nero", "Trajan"],
      correct_index: 1,
      explanation: "Augustus was the first emperor of Rome.",
      source: "Roman History"
    }
  );
  bank.History.hard.push(
    {
      question: "The Meiji Restoration began in which year?",
      choices: ["1853", "1868", "1912", "1603"],
      correct_index: 1,
      explanation: "The Meiji Restoration began in 1868.",
      source: "Japanese History"
    },
    {
      question: "The Marshall Plan primarily aimed at what?",
      choices: [
        "Rebuilding Western Europe",
        "Containing China",
        "Dismantling NATO",
        "Colonizing Africa"
      ],
      correct_index: 0,
      explanation: "It was an economic aid plan to rebuild Western Europe after WWII.",
      source: "Modern History"
    },
    {
      question: "The Congress of Vienna followed which conflict?",
      choices: ["World War I", "Seven Years' War", "Napoleonic Wars", "Crimean War"],
      correct_index: 2,
      explanation: "The Congress of Vienna followed the Napoleonic Wars.",
      source: "European Diplomatic History"
    }
  );

  // === Geography: +10 ===
  bank.Geography.easy.push(
    {
      question: "What is the capital of Canada?",
      choices: ["Toronto", "Vancouver", "Ottawa", "Montreal"],
      correct_index: 2,
      explanation: "The capital of Canada is Ottawa.",
      source: "World Capitals"
    },
    {
      question: "Which is the largest ocean on Earth?",
      choices: ["Atlantic", "Pacific", "Indian", "Arctic"],
      correct_index: 1,
      explanation: "The Pacific Ocean is the largest on Earth.",
      source: "Physical Geography"
    },
    {
      question: "The Sahara Desert is located on which continent?",
      choices: ["Asia", "Africa", "Australia", "South America"],
      correct_index: 1,
      explanation: "The Sahara Desert is in Africa.",
      source: "World Geography"
    },
    {
      question: "Mount Everest lies on the border of which two regions/countries?",
      choices: ["Nepal–China (Tibet)", "India–Pakistan", "China–Mongolia", "Nepal–India"],
      correct_index: 0,
      explanation: "Everest lies on the border between Nepal and China (Tibet).",
      source: "World Geography"
    }
  );
  bank.Geography.med.push(
    {
      question: "The Equator is at 0 degrees of what?",
      choices: ["Longitude", "Latitude", "Declination", "Altitude"],
      correct_index: 1,
      explanation: "The Equator is at 0° latitude.",
      source: "Cartography"
    },
    {
      question: "Istanbul is a major city in which country?",
      choices: ["Greece", "Turkey", "Bulgaria", "Romania"],
      correct_index: 1,
      explanation: "Istanbul is a major city of Turkey.",
      source: "World Cities"
    },
    {
      question: "Which South American country is landlocked?",
      choices: ["Chile", "Ecuador", "Bolivia", "Uruguay"],
      correct_index: 2,
      explanation: "Bolivia (and Paraguay) are landlocked countries.",
      source: "South America"
    }
  );
  bank.Geography.hard.push(
    {
      question: "Which country has the longest coastline?",
      choices: ["Russia", "Australia", "Canada", "Indonesia"],
      correct_index: 2,
      explanation: "Canada has the longest coastline in the world.",
      source: "World Facts"
    },
    {
      question: "The 'Ring of Fire' is associated with which region?",
      choices: ["Atlantic Ridge", "Pacific Basin", "Mediterranean Arc", "Arctic Circle"],
      correct_index: 1,
      explanation: "The Ring of Fire encircles the Pacific Basin.",
      source: "Geology"
    },
    {
      question: "Angel Falls (the world's tallest uninterrupted waterfall) is in which country?",
      choices: ["Peru", "Brazil", "Venezuela", "Colombia"],
      correct_index: 2,
      explanation: "Angel Falls is in Venezuela.",
      source: "World Landmarks"
    }
  );

  // === Culture: +10 ===
  bank.Culture.easy.push(
    {
      question: "Who wrote 'Romeo and Juliet'?",
      choices: ["Charles Dickens", "Leo Tolstoy", "William Shakespeare", "Mark Twain"],
      correct_index: 2,
      explanation: "A famous play by William Shakespeare.",
      source: "Literature"
    },
    {
      question: "Who painted 'The Starry Night'?",
      choices: ["Claude Monet", "Vincent van Gogh", "Pablo Picasso", "Edvard Munch"],
      correct_index: 1,
      explanation: "An 1889 painting by Vincent van Gogh.",
      source: "Art History"
    },
    {
      question: "Which instrument typically has 88 keys?",
      choices: ["Violin", "Flute", "Piano", "Guitar"],
      correct_index: 2,
      explanation: "A standard piano has 88 keys.",
      source: "Music"
    },
    {
      question: "In additive color mixing (light), the primary colors are:",
      choices: ["Red, Yellow, Blue", "Cyan, Magenta, Yellow", "Red, Green, Blue", "Blue, Black, White"],
      correct_index: 2,
      explanation: "The additive primary colors of light are RGB.",
      source: "Color Theory"
    }
  );
  bank.Culture.med.push(
    {
      question: "Haiku is a traditional form of poetry from which country?",
      choices: ["China", "Japan", "Korea", "Vietnam"],
      correct_index: 1,
      explanation: "Haiku is a traditional fixed form of poetry from Japan.",
      source: "Poetry"
    },
    {
      question: "Who composed the ballet 'Swan Lake'?",
      choices: ["Johannes Brahms", "Pyotr Ilyich Tchaikovsky", "Franz Schubert", "Richard Wagner"],
      correct_index: 1,
      explanation: "A signature ballet score by Pyotr Ilyich Tchaikovsky.",
      source: "Classical Music"
    },
    {
      question: "Who wrote the novel '1984'?",
      choices: ["George Orwell", "Aldous Huxley", "J.R.R. Tolkien", "Ernest Hemingway"],
      correct_index: 0,
      explanation: "A dystopian novel by George Orwell.",
      source: "Literature"
    }
  );
  bank.Culture.hard.push(
    {
      question: "Which art movement is Pablo Picasso most associated with?",
      choices: ["Impressionism", "Cubism", "Surrealism", "Baroque"],
      correct_index: 1,
      explanation: "Picasso is closely associated with Cubism.",
      source: "Art Movements"
    },
    {
      question: "Who designed the Solomon R. Guggenheim Museum in New York City?",
      choices: ["Le Corbusier", "Frank Lloyd Wright", "Zaha Hadid", "Mies van der Rohe"],
      correct_index: 1,
      explanation: "NYC's Guggenheim Museum was designed by Frank Lloyd Wright.",
      source: "Architecture"
    },
    {
      question: "A 'raga' is a foundational concept in the classical music of which country?",
      choices: ["China", "India", "Spain", "Greece"],
      correct_index: 1,
      explanation: "A raga is a foundational modal framework in Indian classical music.",
      source: "World Music"
    }
  );

  // === Sports: +10 ===
  bank.Sports.easy.push(
    {
      question: "How many players are on the field for one soccer team?",
      choices: ["9", "10", "11", "12"],
      correct_index: 2,
      explanation: "Each soccer team fields 11 players.",
      source: "Football (Soccer)"
    },
    {
      question: "How many points is a three-pointer worth in basketball?",
      choices: ["1", "2", "3", "4"],
      correct_index: 2,
      explanation: "A three-pointer is worth three points.",
      source: "Basketball"
    },
    {
      question: "How many Grand Slam tournaments are there in tennis each year?",
      choices: ["2", "3", "4", "5"],
      correct_index: 2,
      explanation: "There are four: Australian Open, French Open, Wimbledon, and US Open.",
      source: "Tennis"
    },
    {
      question: "How many outs are there in one half-inning of baseball?",
      choices: ["2", "3", "4", "6"],
      correct_index: 1,
      explanation: "There are three outs per half-inning.",
      source: "Baseball"
    }
  );
  bank.Sports.med.push(
    {
      question: "The Summer Olympic Games are held every how many years?",
      choices: ["2", "3", "4", "5"],
      correct_index: 2,
      explanation: "The Summer Olympics are held every four years.",
      source: "Olympics"
    },
    {
      question: "What is the official marathon distance?",
      choices: ["40 km", "41.195 km", "42.195 km", "45 km"],
      correct_index: 2,
      explanation: "The official marathon distance is 42.195 km.",
      source: "Athletics"
    },
    {
      question: "In volleyball (rally scoring), how many points are needed to win a regular set?",
      choices: ["15", "21", "25", "30"],
      correct_index: 2,
      explanation: "A regular set is played to 25 points (win by two).",
      source: "Volleyball"
    }
  );
  bank.Sports.hard.push(
    {
      question: "Which trophy is awarded to the NHL champions?",
      choices: ["Claret Jug", "Vince Lombardi Trophy", "Stanley Cup", "Larry O'Brien Trophy"],
      correct_index: 2,
      explanation: "The NHL champions receive the Stanley Cup.",
      source: "Ice Hockey"
    },
    {
      question: "How many players are there on a rugby union team (on the field)?",
      choices: ["13", "14", "15", "16"],
      correct_index: 2,
      explanation: "Rugby union teams have 15 players on the field.",
      source: "Rugby"
    },
    {
      question: "The 'Fosbury Flop' technique is associated with which sport?",
      choices: ["Long jump", "High jump", "Pole vault", "Triple jump"],
      correct_index: 1,
      explanation: "The Fosbury Flop is the signature back-first technique in high jump.",
      source: "Athletics"
    }
  );

  // === Technology: +10 ===
  bank.Technology.easy.push(
    {
      question: "What does HTML stand for?",
      choices: [
        "HyperText Markup Language",
        "HighText Machine Language",
        "Hyperlink Text Managing Language",
        "Home Tool Markup Language"
      ],
      correct_index: 0,
      explanation: "The language used to structure web documents.",
      source: "Web"
    },
    {
      question: "CPU stands for what?",
      choices: [
        "Central Processing Unit",
        "Computer Primary Unit",
        "Control Program Utility",
        "Central Peripheral Unit"
      ],
      correct_index: 0,
      explanation: "The central processor that performs computations.",
      source: "Computing"
    },
    {
      question: "Which keyboard shortcut commonly copies selected content?",
      choices: ["Ctrl+V", "Ctrl+C", "Ctrl+X", "Ctrl+Z"],
      correct_index: 1,
      explanation: "The common copy shortcut is Ctrl+C.",
      source: "Productivity"
    },
    {
      question: "Which file extension is commonly used for JavaScript files?",
      choices: [".java", ".py", ".js", ".ts"],
      correct_index: 2,
      explanation: "JavaScript files commonly use the .js extension.",
      source: "Programming"
    }
  );
  bank.Technology.med.push(
    {
      question: "What is the default port for HTTP?",
      choices: ["21", "22", "80", "443"],
      correct_index: 2,
      explanation: "HTTP commonly uses port 80; HTTPS uses 443.",
      source: "Networking"
    },
    {
      question: "Binary numbers are based on which radix (base)?",
      choices: ["2", "8", "10", "16"],
      correct_index: 0,
      explanation: "Binary numbers use base 2.",
      source: "Computer Science"
    },
    {
      question: "SQL is primarily used to do what?",
      choices: [
        "Design user interfaces",
        "Style web pages",
        "Query relational databases",
        "Compress images"
      ],
      correct_index: 2,
      explanation: "SQL is used to query and manipulate relational databases.",
      source: "Databases"
    }
  );
  bank.Technology.hard.push(
    {
      question: "Big-O notation is used to describe what?",
      choices: [
        "CPU clock speed",
        "Algorithmic time/space complexity",
        "Network latency",
        "Screen resolution"
      ],
      correct_index: 1,
      explanation: "It expresses upper bounds on algorithmic time/space complexity.",
      source: "Algorithms"
    },
    {
      question: "Public-key cryptography relies on what?",
      choices: ["Symmetric keys", "Asymmetric keys", "Hash collisions", "Quantum tunneling"],
      correct_index: 1,
      explanation: "Public-key cryptography uses asymmetric key pairs (public/private).",
      source: "Cryptography"
    },
    {
      question: "Compared to virtual machines, containers (e.g., Docker) typically:",
      choices: [
        "Emulate full hardware including BIOS",
        "Bundle a separate kernel per app",
        "Share the host OS kernel",
        "Require nested hypervisors"
      ],
      correct_index: 2,
      explanation: "Containers share the host OS kernel, making them more lightweight than VMs.",
      source: "Systems"
    }
  );
  

  // Optional: quick counts
  try {
    const count = (cat) => ({
      easy: bank[cat].easy.length,
      med: bank[cat].med.length,
      hard: bank[cat].hard.length
    });
    console.log("[Mock] Question counts:",
      "Science", count("Science"),
      "History", count("History"),
      "Geography", count("Geography"),
      "Culture", count("Culture"),
      "Sports", count("Sports"),
      "Technology", count("Technology")
    );
  } catch (e) {}
}

// mock.js - inside class MockAPI
extendQuestionBankExtra(bank) {
  // ---------- Science ----------
  bank.Science.easy.push(
    {
      question: "What is the nearest star to Earth?",
      choices: ["Proxima Centauri", "Sirius", "Betelgeuse", "The Sun"],
      correct_index: 3,
      explanation: "The Sun is Earth's nearest star.",
      source: "Astronomy"
    },
    {
      question: "Which gas do plants release during photosynthesis?",
      choices: ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"],
      correct_index: 0,
      explanation: "Photosynthesis releases oxygen as a by-product.",
      source: "Biology"
    },
    {
      question: "Which state of matter has a fixed volume but not a fixed shape?",
      choices: ["Solid", "Liquid", "Gas", "Plasma"],
      correct_index: 1,
      explanation: "Liquids keep volume but take the container's shape.",
      source: "Physics"
    },
    {
      question: "Which organ is the largest internal organ in the human body?",
      choices: ["Lungs", "Liver", "Brain", "Kidneys"],
      correct_index: 1,
      explanation: "The liver is the largest internal organ.",
      source: "Anatomy"
    },
    {
      question: "Which part of the plant performs most photosynthesis?",
      choices: ["Roots", "Stem", "Leaves", "Flowers"],
      correct_index: 2,
      explanation: "Leaves contain chloroplasts where photosynthesis occurs.",
      source: "Botany"
    }
  );
  bank.Science.med.push(
    {
      question: "What pH value is neutral at 25°C?",
      choices: ["5", "7", "9", "11"],
      correct_index: 1,
      explanation: "A pH of 7 is neutral at standard conditions.",
      source: "Chemistry"
    },
    {
      question: "Which molecule carries oxygen in red blood cells?",
      choices: ["Insulin", "Hemoglobin", "Glucagon", "Keratin"],
      correct_index: 1,
      explanation: "Hemoglobin binds oxygen via iron-containing heme groups.",
      source: "Physiology"
    },
    {
      question: "What is the atomic number of carbon?",
      choices: ["5", "6", "7", "8"],
      correct_index: 1,
      explanation: "Carbon has 6 protons, so atomic number 6.",
      source: "Chemistry"
    },
    {
      question: "The SI unit of frequency is:",
      choices: ["Newton", "Pascal", "Hertz", "Watt"],
      correct_index: 2,
      explanation: "Frequency is measured in hertz (Hz).",
      source: "Physics"
    },
    {
      question: "A chemical bond formed by sharing electrons is called:",
      choices: ["Ionic bond", "Covalent bond", "Hydrogen bond", "Metallic bond"],
      correct_index: 1,
      explanation: "Covalent bonds involve shared electron pairs.",
      source: "Chemistry"
    }
  );
  bank.Science.hard.push(
    {
      question: "The Schrödinger equation is fundamental to which field?",
      choices: ["Classical mechanics", "Thermodynamics", "Quantum mechanics", "Relativity"],
      correct_index: 2,
      explanation: "It governs the wavefunction's evolution in quantum mechanics.",
      source: "Quantum Physics"
    },
    {
      question: "Avogadro's number is approximately:",
      choices: ["6.022×10^22", "6.022×10^23", "3.14×10^23", "9.81×10^23"],
      correct_index: 1,
      explanation: "NA ≈ 6.022×10^23 mol⁻¹.",
      source: "Chemistry"
    },
    {
      question: "In RNA, adenine pairs with:",
      choices: ["Thymine", "Cytosine", "Uracil", "Guanine"],
      correct_index: 2,
      explanation: "RNA uses uracil instead of thymine.",
      source: "Molecular Biology"
    },
    {
      question: "Kepler's second law states that a planet sweeps out equal areas in equal:",
      choices: ["Distances", "Times", "Masses", "Angles"],
      correct_index: 1,
      explanation: "Equal areas in equal times describe orbital speed variation.",
      source: "Astronomy"
    },
    {
      question: "Below a critical temperature, superconductors exhibit:",
      choices: ["Infinite resistance", "Zero resistance", "Negative resistance", "High viscosity"],
      correct_index: 1,
      explanation: "They conduct with effectively zero electrical resistance.",
      source: "Condensed Matter"
    }
  );

  // ---------- History ----------
  bank.History.easy.push(
    {
      question: "Which city is home to the Colosseum?",
      choices: ["Athens", "Rome", "Cairo", "Paris"],
      correct_index: 1,
      explanation: "The Colosseum is in Rome, Italy.",
      source: "World History"
    },
    {
      question: "Cleopatra was a ruler of which ancient land?",
      choices: ["Greece", "Rome", "Egypt", "Persia"],
      correct_index: 2,
      explanation: "She was the last active ruler of the Ptolemaic Kingdom of Egypt.",
      source: "Ancient History"
    },
    {
      question: "The Berlin Wall famously divided which city?",
      choices: ["Vienna", "Prague", "Berlin", "Budapest"],
      correct_index: 2,
      explanation: "It separated East and West Berlin from 1961 to 1989.",
      source: "Modern History"
    },
    {
      question: "In 1492, who completed a transatlantic voyage under Spain?",
      choices: ["Ferdinand Magellan", "James Cook", "Christopher Columbus", "Vasco da Gama"],
      correct_index: 2,
      explanation: "Columbus sailed under the Spanish crown in 1492.",
      source: "Age of Exploration"
    },
    {
      question: "The U.S. Declaration of Independence was adopted in:",
      choices: ["1775", "1776", "1783", "1789"],
      correct_index: 1,
      explanation: "It was adopted on July 4, 1776.",
      source: "American History"
    }
  );
  bank.History.med.push(
    {
      question: "The French Revolution began in:",
      choices: ["1688", "1776", "1789", "1815"],
      correct_index: 2,
      explanation: "The storming of the Bastille occurred in 1789.",
      source: "European History"
    },
    {
      question: "Napoleon's final defeat occurred at:",
      choices: ["Austerlitz", "Waterloo", "Leipzig", "Trafalgar"],
      correct_index: 1,
      explanation: "He was defeated at Waterloo in 1815.",
      source: "Napoleonic Wars"
    },
    {
      question: "Who was nicknamed the 'Iron Lady'?",
      choices: ["Indira Gandhi", "Golda Meir", "Angela Merkel", "Margaret Thatcher"],
      correct_index: 3,
      explanation: "Margaret Thatcher was the UK's first female Prime Minister.",
      source: "Modern History"
    },
    {
      question: "The Mongol Empire was founded by:",
      choices: ["Kublai Khan", "Genghis Khan", "Tamerlane", "Attila"],
      correct_index: 1,
      explanation: "Genghis Khan unified the Mongol tribes.",
      source: "World History"
    },
    {
      question: "The capital of the Byzantine Empire was:",
      choices: ["Rome", "Athens", "Constantinople", "Alexandria"],
      correct_index: 2,
      explanation: "Constantinople (now Istanbul) was the Byzantine capital.",
      source: "Medieval History"
    }
  );
  bank.History.hard.push(
    {
      question: "The Treaty of Tordesillas (1494) divided new lands between:",
      choices: ["Spain & France", "Spain & Portugal", "Portugal & England", "France & England"],
      correct_index: 1,
      explanation: "It split spheres of influence between Spain and Portugal.",
      source: "Early Modern History"
    },
    {
      question: "The Russian Revolution that created the USSR occurred in:",
      choices: ["1905", "1914", "1917", "1922"],
      correct_index: 2,
      explanation: "The Bolshevik Revolution took place in 1917.",
      source: "20th Century History"
    },
    {
      question: "The Long March in China was led by:",
      choices: ["Sun Yat-sen", "Mao Zedong", "Chiang Kai-shek", "Deng Xiaoping"],
      correct_index: 1,
      explanation: "Mao Zedong emerged as CCP leader during the Long March.",
      source: "Asian History"
    },
    {
      question: "The first Holy Roman Emperor was traditionally:",
      choices: ["Otto I", "Frederick I", "Charlemagne", "Henry IV"],
      correct_index: 2,
      explanation: "Charlemagne was crowned in 800 CE.",
      source: "Medieval Europe"
    },
    {
      question: "The D-Day invasion's code name was:",
      choices: ["Operation Torch", "Operation Overlord", "Operation Market Garden", "Operation Barbarossa"],
      correct_index: 1,
      explanation: "Operation Overlord began on June 6, 1944.",
      source: "WWII History"
    }
  );

  // ---------- Geography ----------
  bank.Geography.easy.push(
    {
      question: "What is the capital of Japan?",
      choices: ["Osaka", "Tokyo", "Kyoto", "Sapporo"],
      correct_index: 1,
      explanation: "Tokyo is Japan's capital city.",
      source: "World Capitals"
    },
    {
      question: "Which is the largest continent?",
      choices: ["Africa", "Asia", "North America", "Antarctica"],
      correct_index: 1,
      explanation: "Asia is the largest continent by area and population.",
      source: "World Geography"
    },
    {
      question: "Which river flows through Egypt?",
      choices: ["Amazon", "Yangtze", "Nile", "Danube"],
      correct_index: 2,
      explanation: "The Nile is Egypt's major river.",
      source: "World Rivers"
    },
    {
      question: "Which country is often called the 'Land Down Under'?",
      choices: ["New Zealand", "Australia", "Fiji", "Papua New Guinea"],
      correct_index: 1,
      explanation: "Australia is commonly nicknamed the Land Down Under.",
      source: "World Geography"
    },
    {
      question: "The Eiffel Tower stands in which city?",
      choices: ["Rome", "Madrid", "Paris", "Berlin"],
      correct_index: 2,
      explanation: "The Eiffel Tower is in Paris, France.",
      source: "Landmarks"
    }
  );
  bank.Geography.med.push(
    {
      question: "The Gobi Desert spans parts of which two countries?",
      choices: ["China & Mongolia", "India & Pakistan", "Iran & Iraq", "Chile & Peru"],
      correct_index: 0,
      explanation: "The Gobi lies in northern China and southern Mongolia.",
      source: "Physical Geography"
    },
    {
      question: "Which river flows through London?",
      choices: ["Seine", "Thames", "Tiber", "Elbe"],
      correct_index: 1,
      explanation: "The River Thames runs through London.",
      source: "World Rivers"
    },
    {
      question: "The 'Sunshine State' in the U.S. refers to:",
      choices: ["California", "Florida", "Arizona", "Hawaii"],
      correct_index: 1,
      explanation: "Florida's nickname is the Sunshine State.",
      source: "Geography"
    },
    {
      question: "Barcelona is a city in which country?",
      choices: ["Portugal", "Spain", "Italy", "France"],
      correct_index: 1,
      explanation: "Barcelona is in Spain's Catalonia region.",
      source: "World Cities"
    },
    {
      question: "The sea separating southern Europe and North Africa is the:",
      choices: ["Black Sea", "Red Sea", "Mediterranean Sea", "Caribbean Sea"],
      correct_index: 2,
      explanation: "The Mediterranean lies between Europe and Africa.",
      source: "World Seas"
    }
  );
  bank.Geography.hard.push(
    {
      question: "The Prime Meridian passes through which district in London?",
      choices: ["Westminster", "Chelsea", "Greenwich", "Camden"],
      correct_index: 2,
      explanation: "Greenwich hosts the Royal Observatory and 0° longitude.",
      source: "Cartography"
    },
    {
      question: "K2 is part of which mountain range?",
      choices: ["Himalayas", "Andes", "Karakoram", "Alps"],
      correct_index: 2,
      explanation: "K2 lies in the Karakoram range.",
      source: "Physical Geography"
    },
    {
      question: "The world's deepest lake is:",
      choices: ["Lake Tanganyika", "Lake Baikal", "Caspian Sea", "Lake Vostok"],
      correct_index: 1,
      explanation: "Lake Baikal in Siberia is the deepest.",
      source: "World Records"
    },
    {
      question: "Which country is completely enclaved within South Africa?",
      choices: ["Eswatini", "Lesotho", "Botswana", "Namibia"],
      correct_index: 1,
      explanation: "Lesotho is an enclave entirely surrounded by South Africa.",
      source: "Political Geography"
    },
    {
      question: "Which strait separates European and Asian Turkey?",
      choices: ["Dardanelles", "Bosporus", "Gibraltar", "Malacca"],
      correct_index: 1,
      explanation: "The Bosporus divides Istanbul between Europe and Asia.",
      source: "World Straits"
    }
  );

  // ---------- Culture ----------
  bank.Culture.easy.push(
    {
      question: "Who wrote the 'Harry Potter' series?",
      choices: ["J.K. Rowling", "C.S. Lewis", "Suzanne Collins", "Rick Riordan"],
      correct_index: 0,
      explanation: "J.K. Rowling authored the Harry Potter novels.",
      source: "Literature"
    },
    {
      question: "A traditional Japanese garment is the:",
      choices: ["Hanbok", "Kimono", "Cheongsam", "Dirndl"],
      correct_index: 1,
      explanation: "Kimono is a traditional Japanese robe.",
      source: "World Culture"
    },
    {
      question: "Who painted 'The Last Supper'?",
      choices: ["Leonardo da Vinci", "Raphael", "Michelangelo", "Titian"],
      correct_index: 0,
      explanation: "Da Vinci painted 'The Last Supper' in the 1490s.",
      source: "Art History"
    },
    {
      question: "The tango originated in:",
      choices: ["Spain", "Argentina", "Portugal", "Mexico"],
      correct_index: 1,
      explanation: "Tango originated in the Rio de la Plata region, notably Argentina.",
      source: "Dance"
    },
    {
      question: "Which language commonly uses the Cyrillic alphabet?",
      choices: ["Turkish", "Greek", "Russian", "Arabic"],
      correct_index: 2,
      explanation: "Russian is written with the Cyrillic script.",
      source: "Linguistics"
    }
  );
  bank.Culture.med.push(
    {
      question: "Who is traditionally credited with writing 'The Odyssey'?",
      choices: ["Homer", "Virgil", "Sophocles", "Herodotus"],
      correct_index: 0,
      explanation: "Homer is the legendary author of 'The Odyssey'.",
      source: "Classics"
    },
    {
      question: "An architectural style featuring pointed arches and rib vaults:",
      choices: ["Baroque", "Romanesque", "Gothic", "Renaissance"],
      correct_index: 2,
      explanation: "Gothic architecture is known for pointed arches and flying buttresses.",
      source: "Architecture"
    },
    {
      question: "The primary language of Brazil is:",
      choices: ["Spanish", "Portuguese", "French", "English"],
      correct_index: 1,
      explanation: "Brazil's official language is Portuguese.",
      source: "World Culture"
    },
    {
      question: "Who composed the 'Moonlight Sonata'?",
      choices: ["Mozart", "Beethoven", "Chopin", "Schubert"],
      correct_index: 1,
      explanation: "Ludwig van Beethoven composed it (Piano Sonata No. 14).",
      source: "Classical Music"
    },
    {
      question: "In Norse mythology, the god of thunder is:",
      choices: ["Odin", "Loki", "Thor", "Freyr"],
      correct_index: 2,
      explanation: "Thor wields the hammer Mjölnir.",
      source: "Mythology"
    }
  );
  bank.Culture.hard.push(
    {
      question: "Who painted 'Guernica'?",
      choices: ["Pablo Picasso", "Salvador Dalí", "Joan Miró", "Diego Rivera"],
      correct_index: 0,
      explanation: "Picasso painted 'Guernica' in 1937.",
      source: "Art History"
    },
    {
      question: "The opera 'The Magic Flute' was composed by:",
      choices: ["Mozart", "Verdi", "Puccini", "Rossini"],
      correct_index: 0,
      explanation: "Wolfgang Amadeus Mozart composed it.",
      source: "Opera"
    },
    {
      question: "The epic 'Mahabharata' originates from:",
      choices: ["Greece", "Mesopotamia", "India", "China"],
      correct_index: 2,
      explanation: "It's one of the major Sanskrit epics of ancient India.",
      source: "World Literature"
    },
    {
      question: "Who directed 'Citizen Kane'?",
      choices: ["Alfred Hitchcock", "Orson Welles", "Stanley Kubrick", "Billy Wilder"],
      correct_index: 1,
      explanation: "Orson Welles directed and starred in 'Citizen Kane'.",
      source: "Film"
    },
    {
      question: "Who wrote 'Critique of Pure Reason'?",
      choices: ["Immanuel Kant", "David Hume", "G.W.F. Hegel", "Friedrich Nietzsche"],
      correct_index: 0,
      explanation: "Immanuel Kant authored it in 1781 (2nd ed. 1787).",
      source: "Philosophy"
    }
  );

  // ---------- Sports ----------
  bank.Sports.easy.push(
    {
      question: "How many minutes are in regular time of a soccer match?",
      choices: ["60", "80", "90", "120"],
      correct_index: 2,
      explanation: "Regular time is 90 minutes plus stoppage time.",
      source: "Football (Soccer)"
    },
    {
      question: "In golf, one stroke under par on a hole is called a:",
      choices: ["Bogey", "Birdie", "Eagle", "Albatross"],
      correct_index: 1,
      explanation: "Birdie is one under par; eagle is two under.",
      source: "Golf"
    },
    {
      question: "In bowling, knocking down all pins on the first roll is a:",
      choices: ["Spare", "Split", "Strike", "Turkey"],
      correct_index: 2,
      explanation: "A strike means all ten pins fall on the first ball.",
      source: "Bowling"
    },
    {
      question: "In basketball, a free throw is worth how many points?",
      choices: ["1", "2", "3", "4"],
      correct_index: 0,
      explanation: "Each free throw counts for one point.",
      source: "Basketball"
    },
    {
      question: "In baseball, a home run occurs when:",
      choices: [
        "The batter is walked",
        "The ball is hit over the outfield fence in fair territory",
        "The batter reaches third base",
        "The pitcher strikes out the batter"
      ],
      correct_index: 1,
      explanation: "A fair ball over the fence results in a home run.",
      source: "Baseball"
    }
  );
  bank.Sports.med.push(
    {
      question: "In ODI cricket, each side typically faces how many overs?",
      choices: ["20", "30", "40", "50"],
      correct_index: 3,
      explanation: "ODIs are 50 overs per side.",
      source: "Cricket"
    },
    {
      question: "In American football, a touchdown is worth:",
      choices: ["3 points", "6 points", "7 points", "8 points"],
      correct_index: 1,
      explanation: "A touchdown is 6 points (extra points can add 1 or 2).",
      source: "NFL Rules"
    },
    {
      question: "Regulation ice hockey is divided into how many periods?",
      choices: ["2", "3", "4", "5"],
      correct_index: 1,
      explanation: "Three periods of 20 minutes each.",
      source: "Ice Hockey"
    },
    {
      question: "A standard table tennis game is played to how many points?",
      choices: ["11", "15", "21", "25"],
      correct_index: 0,
      explanation: "Games are played to 11 points (win by two).",
      source: "Table Tennis"
    },
    {
      question: "In badminton, the shuttlecock is also called a:",
      choices: ["Dart", "Feather", "Birdie", "Skittle"],
      correct_index: 2,
      explanation: "Shuttlecock is colloquially called a birdie.",
      source: "Badminton"
    }
  );
  bank.Sports.hard.push(
    {
      question: "In tennis, 'deuce' indicates:",
      choices: ["30–30", "Advantage server", "40–40", "Game point"],
      correct_index: 2,
      explanation: "Deuce is 40–40; a player then needs two points to win the game.",
      source: "Tennis"
    },
    {
      question: "How many squares are on a standard chessboard?",
      choices: ["49", "60", "64", "81"],
      correct_index: 2,
      explanation: "8×8 grid = 64 squares.",
      source: "Chess"
    },
    {
      question: "The 1500 meters is commonly known as the:",
      choices: ["Metric mile", "Short mile", "Half mile", "Double lap"],
      correct_index: 0,
      explanation: "The 1500 m is often nicknamed the metric mile.",
      source: "Track & Field"
    },
    {
      question: "Roland Garros (French Open) is played on which surface?",
      choices: ["Grass", "Clay", "Hard court", "Carpet"],
      correct_index: 1,
      explanation: "The French Open is the premier clay-court Grand Slam.",
      source: "Tennis"
    },
    {
      question: "In sumo wrestling, the highest rank is:",
      choices: ["Ozeki", "Sekiwake", "Yokozuna", "Komusubi"],
      correct_index: 2,
      explanation: "Yokozuna is the top rank in sumo.",
      source: "Sumo"
    }
  );

  // ---------- Technology ----------
  bank.Technology.easy.push(
    {
      question: "What does URL stand for?",
      choices: [
        "Universal Routing Layer",
        "Unified Resource Link",
        "Uniform Resource Locator",
        "User Reference Locator"
      ],
      correct_index: 2,
      explanation: "A URL is an address for resources on the web.",
      source: "Web"
    },
    {
      question: "What does RAM stand for?",
      choices: [
        "Random Access Memory",
        "Read Any Memory",
        "Rapid Allocation Module",
        "Range Address Memory"
      ],
      correct_index: 0,
      explanation: "RAM is fast volatile memory used by programs.",
      source: "Computing"
    },
    {
      question: "Which shortcut commonly pastes copied content?",
      choices: ["Ctrl+C", "Ctrl+V", "Ctrl+X", "Ctrl+Z"],
      correct_index: 1,
      explanation: "Ctrl+V is the usual paste shortcut.",
      source: "Productivity"
    },
    {
      question: "Which file extension is standard for JSON data?",
      choices: [".js", ".json", ".xml", ".yml"],
      correct_index: 1,
      explanation: "JSON files typically use the .json extension.",
      source: "Data Formats"
    },
    {
      question: "Apple's mobile operating system is called:",
      choices: ["Android", "iOS", "macOS", "watchOS"],
      correct_index: 1,
      explanation: "iOS runs on iPhone and iPad (iPadOS variant).",
      source: "Mobile"
    }
  );
  bank.Technology.med.push(
    {
      question: "IP stands for:",
      choices: ["Internet Protocol", "Internal Program", "Interface Package", "Integrated Peripheral"],
      correct_index: 0,
      explanation: "IP routes packets across networks.",
      source: "Networking"
    },
    {
      question: "Which language is primarily used to style web pages?",
      choices: ["HTML", "CSS", "JavaScript", "SQL"],
      correct_index: 1,
      explanation: "CSS controls presentation and layout.",
      source: "Web"
    },
    {
      question: "Git is mainly used for:",
      choices: ["Spreadsheets", "Video editing", "Version control", "3D modeling"],
      correct_index: 2,
      explanation: "Git tracks changes in source code over time.",
      source: "Developer Tools"
    },
    {
      question: "GPU stands for:",
      choices: [
        "General Processing Unit",
        "Graphical Peripheral Unit",
        "Graphics Processing Unit",
        "Graph Protocol Unit"
      ],
      correct_index: 2,
      explanation: "GPUs accelerate graphics and parallel workloads.",
      source: "Computing"
    },
    {
      question: "A device that converts AC to DC is a:",
      choices: ["Transformer", "Rectifier", "Inverter", "Oscillator"],
      correct_index: 1,
      explanation: "A rectifier converts alternating current to direct current.",
      source: "Electronics"
    }
  );
  bank.Technology.hard.push(
    {
      question: "Which algorithm is commonly used to find the shortest path in a graph with non-negative weights?",
      choices: ["Kruskal", "Dijkstra", "Prim", "Bellman-Ford"],
      correct_index: 1,
      explanation: "Dijkstra's algorithm computes shortest paths efficiently for non-negative edges.",
      source: "Algorithms"
    },
    {
      question: "DNS primarily uses which default port?",
      choices: ["21", "25", "53", "110"],
      correct_index: 2,
      explanation: "DNS typically operates over port 53 (UDP/TCP).",
      source: "Networking"
    },
    {
      question: "AES is an example of:",
      choices: ["Asymmetric cipher", "Symmetric cipher", "Hash function", "Stream codec"],
      correct_index: 1,
      explanation: "AES is a symmetric block cipher standard.",
      source: "Cryptography"
    },
    {
      question: "The TCP connection setup involves which sequence?",
      choices: [
        "ACK → ACK → SYN",
        "SYN → SYN-ACK → ACK",
        "FIN → ACK → RST",
        "GET → 200 OK → FIN"
      ],
      correct_index: 1,
      explanation: "This is the classic three-way handshake.",
      source: "Networking"
    },
    {
      question: "Database normalization primarily aims to reduce:",
      choices: ["Indexes", "Redundancy", "Latency", "Storage speed"],
      correct_index: 1,
      explanation: "Normalization minimizes redundancy and anomalies.",
      source: "Databases"
    }
  );

    // --- Science (easy) : +5 ---
  bank.Science.easy.push(
    {
      question: "Which planet is known as the Red Planet?",
      choices: ["Venus", "Mars", "Jupiter", "Mercury"],
      correct_index: 1,
      explanation: "Mars appears reddish due to iron oxide (rust) on its surface.",
      source: "Astronomy"
    },
    {
      question: "Humans primarily exhale which gas?",
      choices: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
      correct_index: 2,
      explanation: "Carbon dioxide is the main waste gas from cellular respiration.",
      source: "Biology"
    },
    {
      question: "What is the SI unit of electric current?",
      choices: ["Volt", "Ohm", "Ampere", "Coulomb"],
      correct_index: 2,
      explanation: "Electric current is measured in amperes (A).",
      source: "Physics"
    },
    {
      question: "Which cell structure contains most of the genetic material?",
      choices: ["Mitochondria", "Golgi apparatus", "Nucleus", "Ribosome"],
      correct_index: 2,
      explanation: "The nucleus houses the majority of a cell's DNA.",
      source: "Cell Biology"
    },
    {
      question: "What is the process called when liquid changes to gas at the surface?",
      choices: ["Condensation", "Sublimation", "Evaporation", "Freezing"],
      correct_index: 2,
      explanation: "Evaporation occurs at the surface of a liquid below its boiling point.",
      source: "Chemistry"
    }
  );

  // --- Science (med) : +5 ---
  bank.Science.med.push(
    {
      question: "Which organelle modifies and packages proteins for secretion?",
      choices: ["Lysosome", "Golgi apparatus", "Mitochondria", "Ribosome"],
      correct_index: 1,
      explanation: "The Golgi apparatus processes and packages proteins into vesicles.",
      source: "Cell Biology"
    },
    {
      question: "Which layer lies directly beneath Earth's crust?",
      choices: ["Core", "Mantle", "Lithosphere", "Atmosphere"],
      correct_index: 1,
      explanation: "The mantle is located below the crust and above the core.",
      source: "Geology"
    },
    {
      question: "Which human blood type is considered the universal donor?",
      choices: ["AB+", "O-", "O+", "A-"],
      correct_index: 1,
      explanation: "Type O negative blood lacks A, B, and Rh antigens.",
      source: "Hematology"
    },
    {
      question: "Which enzyme synthesizes DNA during replication?",
      choices: ["RNA polymerase", "DNA ligase", "DNA polymerase", "Helicase"],
      correct_index: 2,
      explanation: "DNA polymerase adds nucleotides to form the new DNA strand.",
      source: "Molecular Biology"
    },
    {
      question: "Noble gases are found in which group of the periodic table?",
      choices: ["Group 1", "Group 2", "Group 17", "Group 18"],
      correct_index: 3,
      explanation: "Noble gases reside in Group 18 and are largely inert.",
      source: "Chemistry"
    }
  );

  // --- Science (hard) : +5 ---
  bank.Science.hard.push(
    {
      question: "The Pauli exclusion principle applies to which class of particles?",
      choices: ["Bosons", "Photons", "Fermions", "Gluons"],
      correct_index: 2,
      explanation: "No two identical fermions can occupy the same quantum state.",
      source: "Quantum Mechanics"
    },
    {
      question: "Which particle mediates the electromagnetic force?",
      choices: ["Graviton", "Gluon", "Photon", "W/Z bosons"],
      correct_index: 2,
      explanation: "Photons are the gauge bosons of electromagnetism.",
      source: "Particle Physics"
    },
    {
      question: "General relativity describes gravity as:",
      choices: ["A contact force", "An electrostatic effect", "Curvature of spacetime", "Fluid pressure"],
      correct_index: 2,
      explanation: "Mass–energy curves spacetime, producing gravitational effects.",
      source: "Relativity"
    },
    {
      question: "A reaction is spontaneous at constant T and P when:",
      choices: ["ΔH < 0", "ΔS < 0", "ΔG < 0", "Q = K"],
      correct_index: 2,
      explanation: "Negative Gibbs free energy change (ΔG < 0) indicates spontaneity.",
      source: "Thermodynamics"
    },
    {
      question: "RNA splicing removes which sequences from pre-mRNA?",
      choices: ["Exons", "Introns", "Promoters", "Enhancers"],
      correct_index: 1,
      explanation: "Introns are removed; exons are joined to form mature mRNA.",
      source: "Molecular Biology"
    }
  );

  // --- History (easy) : +5 ---
  bank.History.easy.push(
    {
      question: "The Parthenon stands in which city?",
      choices: ["Athens", "Rome", "Alexandria", "Istanbul"],
      correct_index: 0,
      explanation: "The Parthenon is a famous temple on the Acropolis of Athens.",
      source: "Ancient History"
    },
    {
      question: "The Taj Mahal is located in which country?",
      choices: ["Pakistan", "India", "Bangladesh", "Sri Lanka"],
      correct_index: 1,
      explanation: "The Taj Mahal is in Agra, India.",
      source: "World Heritage"
    },
    {
      question: "The Rosetta Stone was key to deciphering which script?",
      choices: ["Cuneiform", "Linear B", "Hieroglyphs", "Runes"],
      correct_index: 2,
      explanation: "It enabled scholars to decode ancient Egyptian hieroglyphs.",
      source: "Archaeology"
    },
    {
      question: "Which ship carried the Pilgrims to North America in 1620?",
      choices: ["Santa María", "Endeavour", "Mayflower", "Beagle"],
      correct_index: 2,
      explanation: "The Mayflower transported English Pilgrims to Plymouth.",
      source: "Early Modern History"
    },
    {
      question: "Machu Picchu is associated with which civilization?",
      choices: ["Maya", "Aztec", "Inca", "Olmec"],
      correct_index: 2,
      explanation: "Machu Picchu was built by the Inca civilization.",
      source: "Pre-Columbian History"
    }
  );

  // --- History (med) : +5 ---
  bank.History.med.push(
    {
      question: "Who initiated the Protestant Reformation in 1517?",
      choices: ["John Calvin", "Martin Luther", "John Wycliffe", "Ulrich Zwingli"],
      correct_index: 1,
      explanation: "Martin Luther's Ninety-five Theses sparked the movement.",
      source: "European History"
    },
    {
      question: "The American Civil War began in which year?",
      choices: ["1859", "1861", "1863", "1865"],
      correct_index: 1,
      explanation: "Hostilities began in 1861 with the attack on Fort Sumter.",
      source: "American History"
    },
    {
      question: "Who led the Soviet Union during the Cuban Missile Crisis?",
      choices: ["Joseph Stalin", "Nikita Khrushchev", "Leonid Brezhnev", "Mikhail Gorbachev"],
      correct_index: 1,
      explanation: "Khrushchev was the Soviet Premier in 1962.",
      source: "Cold War"
    },
    {
      question: "Suleiman the Magnificent ruled which empire?",
      choices: ["Mughal", "Ottoman", "Safavid", "Byzantine"],
      correct_index: 1,
      explanation: "He was a prominent sultan of the Ottoman Empire.",
      source: "World History"
    },
    {
      question: "Which explorer's expedition achieved the first circumnavigation?",
      choices: ["James Cook", "Ferdinand Magellan", "Amerigo Vespucci", "Zheng He"],
      correct_index: 1,
      explanation: "Magellan's expedition (completed by Elcano) first circumnavigated Earth.",
      source: "Age of Exploration"
    }
  );

  // --- History (hard) : +5 ---
  bank.History.hard.push(
    {
      question: "In which year did the Battle of Hastings occur?",
      choices: ["1066", "1215", "1415", "1588"],
      correct_index: 0,
    explanation: "William the Conqueror defeated Harold II in 1066.",
      source: "Medieval Europe"
    },
    {
      question: "The Peloponnesian War was primarily fought between:",
      choices: ["Athens & Sparta", "Rome & Carthage", "Persia & Greece", "Macedon & Persia"],
      correct_index: 0,
      explanation: "It pitted Athens and its allies against Sparta and the Peloponnesian League.",
      source: "Ancient Greece"
    },
    {
      question: "The Taiping Rebellion occurred under which Chinese dynasty?",
      choices: ["Han", "Tang", "Qing", "Ming"],
      correct_index: 2,
      explanation: "The Taiping Rebellion ravaged Qing China in the mid-19th century.",
      source: "Chinese History"
    },
    {
      question: "The Peace of Augsburg (1555) established which principle?",
      choices: [
        "Balance of power",
        "Cuius regio, eius religio",
        "Freedom of the seas",
        "Popular sovereignty"
      ],
      correct_index: 1,
      explanation: "Rulers could determine their state's religion within the HRE.",
      source: "Early Modern Europe"
    },
    {
      question: "The Treaty of Versailles was signed in:",
      choices: ["1917", "1918", "1919", "1920"],
      correct_index: 2,
      explanation: "It formally ended WWI terms with Germany in 1919.",
      source: "20th Century History"
    }
  );

  // --- Geography (easy) : +5 ---
  bank.Geography.easy.push(
    {
      question: "What is the capital of Italy?",
      choices: ["Rome", "Milan", "Florence", "Naples"],
      correct_index: 0,
      explanation: "Rome is the capital city of Italy.",
      source: "World Capitals"
    },
    {
      question: "Which country is the largest by land area?",
      choices: ["Canada", "China", "United States", "Russia"],
      correct_index: 3,
      explanation: "Russia is the world's largest country by area.",
      source: "World Geography"
    },
    {
      question: "Which country is both an island and a continent?",
      choices: ["Iceland", "Australia", "Madagascar", "Greenland"],
      correct_index: 1,
      explanation: "Australia is both a country and a continent.",
      source: "Geography"
    },
    {
      question: "Which river flows through Paris?",
      choices: ["Danube", "Seine", "Thames", "Rhine"],
      correct_index: 1,
      explanation: "The Seine runs through the heart of Paris.",
      source: "World Rivers"
    },
    {
      question: "What is the capital of South Korea?",
      choices: ["Busan", "Seoul", "Incheon", "Daegu"],
      correct_index: 1,
      explanation: "Seoul is the capital city of the Republic of Korea.",
      source: "World Capitals"
    }
  );

  // --- Geography (med) : +5 ---
  bank.Geography.med.push(
    {
      question: "What is the capital of New Zealand?",
      choices: ["Auckland", "Wellington", "Christchurch", "Hamilton"],
      correct_index: 1,
      explanation: "Wellington, not Auckland, is the capital.",
      source: "World Capitals"
    },
    {
      question: "The Great Barrier Reef is off the coast of which country?",
      choices: ["Indonesia", "Australia", "Philippines", "Fiji"],
      correct_index: 1,
      explanation: "It lies in the Coral Sea off Australia’s northeast coast.",
      source: "Physical Geography"
    },
    {
      question: "Which U.S. state is nicknamed the 'Aloha State'?",
      choices: ["California", "Hawaii", "Florida", "Alaska"],
      correct_index: 1,
      explanation: "Hawaii is known as the Aloha State.",
      source: "U.S. Geography"
    },
    {
      question: "The Danube River empties into which body of water?",
      choices: ["Baltic Sea", "Black Sea", "Mediterranean Sea", "Caspian Sea"],
      correct_index: 1,
      explanation: "The Danube flows into the Black Sea.",
      source: "World Rivers"
    },
    {
      question: "The highest mountain in Africa is:",
      choices: ["Mount Kenya", "Kilimanjaro", "Atlas Mountains", "Rwenzori"],
      correct_index: 1,
      explanation: "Mount Kilimanjaro is Africa’s highest peak.",
      source: "World Geography"
    }
  );

  // --- Geography (hard) : +5 ---
  bank.Geography.hard.push(
    {
      question: "Which Russian exclave lies between Poland and Lithuania?",
      choices: ["Kaliningrad", "Crimea", "Transnistria", "Abkhazia"],
      correct_index: 0,
      explanation: "Kaliningrad Oblast sits on the Baltic Sea between those countries.",
      source: "Political Geography"
    },
    {
      question: "What is the capital of Kazakhstan?",
      choices: ["Almaty", "Astana", "Shymkent", "Karaganda"],
      correct_index: 1,
      explanation: "The capital is Astana (formerly Nur-Sultan).",
      source: "World Capitals"
    },
    {
      question: "The parallel at approximately 23.5° N is called the:",
      choices: ["Tropic of Capricorn", "Equator", "Tropic of Cancer", "Arctic Circle"],
      correct_index: 2,
      explanation: "The Tropic of Cancer marks the northernmost latitude of the Sun’s zenith.",
      source: "Cartography"
    },
    {
      question: "Lake Titicaca is shared by which two countries?",
      choices: ["Peru & Bolivia", "Chile & Argentina", "Brazil & Bolivia", "Peru & Ecuador"],
      correct_index: 0,
      explanation: "Lake Titicaca straddles the border of Peru and Bolivia.",
      source: "World Geography"
    },
    {
      question: "Which strait connects the Red Sea to the Gulf of Aden?",
      choices: ["Hormuz", "Bab el-Mandeb", "Bosporus", "Gibraltar"],
      correct_index: 1,
      explanation: "The Bab el-Mandeb links the Red Sea and Gulf of Aden.",
      source: "World Straits"
    }
  );

  // --- Culture (easy) : +5 ---
  bank.Culture.easy.push(
    {
      question: "What is the primary language spoken in Spain?",
      choices: ["Spanish", "Portuguese", "Catalan", "Italian"],
      correct_index: 0,
      explanation: "Spanish (Castilian) is Spain’s primary language.",
      source: "Linguistics"
    },
    {
      question: "Who wrote 'The Hobbit'?",
      choices: ["C.S. Lewis", "J.R.R. Tolkien", "George R.R. Martin", "Ursula K. Le Guin"],
      correct_index: 1,
      explanation: "Tolkien authored 'The Hobbit' and 'The Lord of the Rings'.",
      source: "Literature"
    },
    {
      question: "Which instrument typically has four strings and is played with a bow?",
      choices: ["Violin", "Flute", "Clarinet", "Trumpet"],
      correct_index: 0,
      explanation: "The violin is a four-stringed bowed instrument.",
      source: "Music"
    },
    {
      question: "A holiday commonly associated with decorated trees and gift-giving is:",
      choices: ["Easter", "Christmas", "Halloween", "Thanksgiving"],
      correct_index: 1,
      explanation: "Christmas traditions often include trees and gift exchanges.",
      source: "Culture"
    },
    {
      question: "The art of paper folding is called:",
      choices: ["Origami", "Calligraphy", "Mosaic", "Marquetry"],
      correct_index: 0,
      explanation: "Origami is the Japanese art of paper folding.",
      source: "Arts"
    }
  );

  // --- Culture (med) : +5 ---
  bank.Culture.med.push(
    {
      question: "Who painted 'Girl with a Pearl Earring'?",
      choices: ["Rembrandt", "Johannes Vermeer", "Caravaggio", "Rubens"],
      correct_index: 1,
      explanation: "The painting is attributed to the Dutch artist Vermeer.",
      source: "Art History"
    },
    {
      question: "The sitar is a traditional string instrument from which country?",
      choices: ["China", "India", "Turkey", "Iran"],
      correct_index: 1,
      explanation: "The sitar is widely used in Indian classical music.",
      source: "World Music"
    },
    {
      question: "Who wrote 'Pride and Prejudice'?",
      choices: ["Emily Brontë", "Jane Austen", "Mary Shelley", "Louisa May Alcott"],
      correct_index: 1,
      explanation: "Jane Austen published it in 1813.",
      source: "Literature"
    },
    {
      question: "The Sagrada Família in Barcelona was designed by:",
      choices: ["Gaudí", "Mies van der Rohe", "Le Corbusier", "Frank Gehry"],
      correct_index: 0,
      explanation: "Antoni Gaudí’s basilica remains under construction.",
      source: "Architecture"
    },
    {
      question: "A traditional Korean fermented dish made with seasoned vegetables is:",
      choices: ["Tempura", "Kimchi", "Pho", "Baklava"],
      correct_index: 1,
      explanation: "Kimchi is central to Korean cuisine.",
      source: "Culinary Arts"
    }
  );

  // --- Culture (hard) : +5 ---
  bank.Culture.hard.push(
    {
      question: "Who composed the opera 'La Traviata'?",
      choices: ["Gioachino Rossini", "Giuseppe Verdi", "Gaetano Donizetti", "Giacomo Puccini"],
      correct_index: 1,
      explanation: "Verdi premiered 'La Traviata' in 1853.",
      source: "Opera"
    },
    {
      question: "Who wrote the philosophical work 'Being and Time'?",
      choices: ["Martin Heidegger", "Jean-Paul Sartre", "Karl Jaspers", "Edmund Husserl"],
      correct_index: 0,
      explanation: "Heidegger published 'Sein und Zeit' in 1927.",
      source: "Philosophy"
    },
    {
      question: "Who painted 'The Persistence of Memory'?",
      choices: ["Joan Miró", "Pablo Picasso", "Salvador Dalí", "Henri Matisse"],
      correct_index: 2,
      explanation: "Dalí’s iconic melting clocks were painted in 1931.",
      source: "Surrealism"
    },
    {
      question: "'Ulysses' by James Joyce is associated with which literary movement?",
      choices: ["Romanticism", "Realism", "Modernism", "Naturalism"],
      correct_index: 2,
      explanation: "'Ulysses' is a hallmark of modernist literature.",
      source: "Literary Studies"
    },
    {
      question: "The Japanese art of flower arrangement is called:",
      choices: ["Origami", "Ikebana", "Ukiyo-e", "Kintsugi"],
      correct_index: 1,
      explanation: "Ikebana emphasizes harmony, line, and balance.",
      source: "Arts"
    }
  );

  // --- Sports (easy) : +5 ---
  bank.Sports.easy.push(
    {
      question: "How many bases are on a baseball field?",
      choices: ["3", "4", "5", "6"],
      correct_index: 1,
      explanation: "There are four: first, second, third, and home plate.",
      source: "Baseball"
    },
    {
      question: "In soccer, scoring three goals in a single game is called a:",
      choices: ["Brace", "Hat-trick", "Clean sheet", "Golden goal"],
      correct_index: 1,
      explanation: "A hat-trick is three goals by the same player.",
      source: "Football (Soccer)"
    },
    {
      question: "In tennis, what term is used for zero points?",
      choices: ["Nil", "Blank", "Love", "Void"],
      correct_index: 2,
      explanation: "Zero in tennis scoring is called 'love'.",
      source: "Tennis"
    },
    {
      question: "How many players from one team are on the court in basketball?",
      choices: ["4", "5", "6", "7"],
      correct_index: 1,
      explanation: "Five players per team are on the court.",
      source: "Basketball"
    },
    {
      question: "In golf, the closely mown area containing the hole is the:",
      choices: ["Fairway", "Rough", "Green", "Bunker"],
      correct_index: 2,
      explanation: "The green is where putting occurs.",
      source: "Golf"
    }
  );

  // --- Sports (med) : +5 ---
  bank.Sports.med.push(
    {
      question: "In volleyball, how many players are on the court per team?",
      choices: ["5", "6", "7", "8"],
      correct_index: 1,
      explanation: "Volleyball teams field six players on court.",
      source: "Volleyball"
    },
    {
      question: "Which flag indicates the end of a motor race?",
      choices: ["Red", "Yellow", "Green", "Checkered"],
      correct_index: 3,
      explanation: "The checkered flag signals the finish.",
      source: "Motorsport"
    },
    {
      question: "A regulation Major League Baseball game has how many innings?",
      choices: ["7", "8", "9", "10"],
      correct_index: 2,
      explanation: "MLB regulation is nine innings.",
      source: "Baseball"
    },
    {
      question: "In baseball, a grand slam scores how many runs?",
      choices: ["2", "3", "4", "5"],
      correct_index: 2,
      explanation: "A grand slam is a home run with the bases loaded (4 runs).",
      source: "Baseball"
    },
    {
      question: "In American football, a safety is worth how many points?",
      choices: ["1", "2", "3", "6"],
      correct_index: 1,
      explanation: "A safety awards two points to the defense.",
      source: "NFL Rules"
    }
  );

  // --- Sports (hard) : +5 ---
  bank.Sports.hard.push(
    {
      question: "How many players are on a cricket team (on the fielding side)?",
      choices: ["9", "10", "11", "12"],
      correct_index: 2,
      explanation: "Cricket teams field eleven players.",
      source: "Cricket"
    },
    {
      question: "What is the maximum break in snooker without fouls?",
      choices: ["147", "155", "132", "120"],
      correct_index: 0,
      explanation: "A 147 break includes 15 reds with blacks and all colors.",
      source: "Cue Sports"
    },
    {
      question: "The U.S. Triple Crown of Thoroughbred Racing includes:",
      choices: [
        "Kentucky Derby, Preakness, Belmont",
        "Derby, Breeders' Cup, Travers",
        "Belmont, Haskell, Pegasus",
        "Oaks, St Leger, Grand National"
      ],
      correct_index: 0,
      explanation: "The Triple Crown comprises the Derby, Preakness, and Belmont Stakes.",
      source: "Horse Racing"
    },
    {
      question: "The track cycling event 'Keirin' originated in which country?",
      choices: ["China", "Japan", "Germany", "Netherlands"],
      correct_index: 1,
      explanation: "Keirin originated in Japan.",
      source: "Cycling"
    },
    {
      question: "In ice hockey, how many players per team are on the ice during regular play?",
      choices: ["5", "6", "7", "8"],
      correct_index: 1,
      explanation: "Each team has six players on the ice, including the goalie.",
      source: "Ice Hockey"
    }
  );

  // --- Technology (easy) : +5 ---
  bank.Technology.easy.push(
    {
      question: "What does HTTP stand for?",
      choices: [
        "HyperText Transfer Protocol",
        "High Throughput Transport Protocol",
        "Host Transfer Text Protocol",
        "Hybrid Transmission Protocol"
      ],
      correct_index: 0,
      explanation: "HTTP is the application protocol for the web.",
      source: "Web"
    },
    {
      question: "Which keyboard shortcut commonly undoes the last action?",
      choices: ["Ctrl+Y", "Ctrl+Z", "Ctrl+U", "Ctrl+R"],
      correct_index: 1,
      explanation: "Ctrl+Z is the common undo shortcut.",
      source: "Productivity"
    },
    {
      question: "Which file extension is used for Python files?",
      choices: [".jsx", ".java", ".py", ".ps1"],
      correct_index: 2,
      explanation: "Python source files typically use the .py extension.",
      source: "Programming"
    },
    {
      question: "Android is developed by which company?",
      choices: ["Apple", "Google", "Microsoft", "Samsung"],
      correct_index: 1,
      explanation: "Google develops the Android operating system.",
      source: "Mobile"
    },
    {
      question: "Which of the following is an output device?",
      choices: ["Keyboard", "Mouse", "Monitor", "Microphone"],
      correct_index: 2,
      explanation: "A monitor displays visual output from the computer.",
      source: "Computing"
    }
  );

  // --- Technology (med) : +5 ---
  bank.Technology.med.push(
    {
      question: "CLI stands for:",
      choices: [
        "Client Link Interface",
        "Command-Line Interface",
        "Code Level Instruction",
        "Control Logic Integrator"
      ],
      correct_index: 1,
      explanation: "CLI allows users to interact by typing commands.",
      source: "Systems"
    },
    {
      question: "SSD stands for:",
      choices: [
        "Solid-State Drive",
        "Structured Storage Device",
        "Serial Storage Disk",
        "Standard State Disk"
      ],
      correct_index: 0,
      explanation: "SSDs use flash memory and have no moving parts.",
      source: "Hardware"
    },
    {
      question: "How many bits are in an IPv4 address?",
      choices: ["16", "32", "64", "128"],
      correct_index: 1,
      explanation: "IPv4 uses 32-bit addresses.",
      source: "Networking"
    },
    {
      question: "JSON stands for:",
      choices: [
        "Java Standard Object Notation",
        "JavaScript Object Notation",
        "Joined Serialized Object Network",
        "Jumbo Structured Object Notation"
      ],
      correct_index: 1,
      explanation: "JSON is a lightweight data-interchange format.",
      source: "Data Formats"
    },
    {
      question: "A primary key in a relational table must be:",
      choices: ["Nullable", "Unique", "Encrypted", "Indexed only"],
      correct_index: 1,
      explanation: "Primary keys uniquely identify each row.",
      source: "Databases"
    }
  );

  // --- Technology (hard) : +5 ---
  bank.Technology.hard.push(
    {
      question: "What is the time complexity of binary search on a sorted array?",
      choices: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
      correct_index: 1,
      explanation: "Each step halves the search space, yielding logarithmic time.",
      source: "Algorithms"
    },
    {
      question: "HTTP status code 'Unauthorized' is:",
      choices: ["400", "401", "403", "404"],
      correct_index: 1,
      explanation: "401 indicates that authentication is required or has failed.",
      source: "Web"
    },
    {
      question: "According to the CAP theorem, a distributed system cannot simultaneously provide:",
      choices: [
        "Consistency, Availability, and Partition tolerance",
        "Latency, Throughput, and Durability",
        "Indexing, Sharding, and Caching",
        "Reliability, Scalability, and Security"
      ],
      correct_index: 0,
      explanation: "Under partition, systems must choose between consistency and availability.",
      source: "Distributed Systems"
    },
    {
      question: "In ACID properties, the 'I' stands for:",
      choices: ["Isolation", "Integrity", "Indexing", "Interface"],
      correct_index: 0,
      explanation: "Isolation ensures transactions do not interfere with each other.",
      source: "Databases"
    },
    {
      question: "In a Dockerfile, which instruction specifies the base image?",
      choices: ["RUN", "FROM", "BASE", "IMAGE"],
      correct_index: 1,
      explanation: "The FROM instruction declares the base image.",
      source: "Containers"
    }
  );

    // --- Science (easy) : +5 ---
  bank.Science.easy.push(
    {
      question: "What do bees mainly collect to make honey?",
      choices: ["Sap", "Nectar", "Pollen", "Water"],
      correct_index: 1,
      explanation: "Bees transform flower nectar into honey.",
      source: "Biology"
    },
    {
      question: "What vitamin is primarily produced in skin by sunlight?",
      choices: ["Vitamin A", "Vitamin C", "Vitamin D", "Vitamin K"],
      correct_index: 2,
      explanation: "UV exposure triggers Vitamin D synthesis in the skin.",
      source: "Nutrition"
    },
    {
      question: "H₂O is the chemical formula for what?",
      choices: ["Hydrogen", "Oxygen", "Water", "Hydrogen peroxide"],
      correct_index: 2,
      explanation: "Two hydrogens and one oxygen form water.",
      source: "Chemistry"
    },
    {
      question: "Which sense organ detects light?",
      choices: ["Ear", "Nose", "Eye", "Tongue"],
      correct_index: 2,
      explanation: "The eye detects light via photoreceptors.",
      source: "Anatomy"
    },
    {
      question: "Humans primarily need which gas to breathe?",
      choices: ["Nitrogen", "Oxygen", "Carbon dioxide", "Helium"],
      correct_index: 1,
      explanation: "Cells require oxygen for aerobic respiration.",
      source: "Physiology"
    }
  );

  // --- Science (med) : +5 ---
  bank.Science.med.push(
    {
      question: "Which organelle produces most ATP in eukaryotic cells?",
      choices: ["Golgi", "Lysosome", "Mitochondrion", "Ribosome"],
      correct_index: 2,
      explanation: "Mitochondria generate ATP via oxidative phosphorylation.",
      source: "Cell Biology"
    },
    {
      question: "Which gas law states that pressure is inversely proportional to volume at constant temperature?",
      choices: ["Charles's law", "Boyle's law", "Avogadro's law", "Gay-Lussac's law"],
      correct_index: 1,
      explanation: "Boyle's law: P ∝ 1/V (at constant T and n).",
      source: "Physics"
    },
    {
      question: "Which vitamin is essential for blood clotting?",
      choices: ["Vitamin B12", "Vitamin E", "Vitamin K", "Vitamin C"],
      correct_index: 2,
      explanation: "Vitamin K is required to synthesize clotting factors.",
      source: "Biochemistry"
    },
    {
      question: "Which brain region primarily coordinates balance and movement?",
      choices: ["Cerebrum", "Cerebellum", "Medulla", "Hypothalamus"],
      correct_index: 1,
      explanation: "The cerebellum fine-tunes motor activity and balance.",
      source: "Neuroscience"
    },
    {
      question: "Approximate speed of light in vacuum is:",
      choices: ["3.0×10^6 m/s", "3.0×10^7 m/s", "3.0×10^8 m/s", "3.0×10^9 m/s"],
      correct_index: 2,
      explanation: "c ≈ 3.0×10^8 meters per second.",
      source: "Physics"
    }
  );

  // --- Science (hard) : +5 ---
  bank.Science.hard.push(
    {
      question: "The Heisenberg principle limits simultaneous knowledge of:",
      choices: ["Mass & charge", "Position & momentum", "Spin & parity", "Energy & mass"],
      correct_index: 1,
      explanation: "Uncertainty relates Δx and Δp via ħ/2.",
      source: "Quantum Mechanics"
    },
    {
      question: "Noether's theorem links symmetries to:",
      choices: ["Phase shifts", "Conservation laws", "Wave collapse", "Gauge fixing"],
      correct_index: 1,
      explanation: "Continuous symmetries correspond to conserved quantities.",
      source: "Theoretical Physics"
    },
    {
      question: "Planck's constant is commonly denoted by:",
      choices: ["k", "c", "h", "G"],
      correct_index: 2,
      explanation: "Planck's constant (h) quantizes action/energy relations.",
      source: "Quantum Physics"
    },
    {
      question: "Ideal gases behave most ideally under:",
      choices: ["Low T, high P", "Low T, low P", "High T, low P", "High T, high P"],
      correct_index: 2,
      explanation: "High temperature and low pressure minimize interactions.",
      source: "Thermodynamics"
    },
    {
      question: "Mendel's law of independent assortment applies best when genes are:",
      choices: ["Linked closely", "On mitochondria", "On different chromosomes", "Imprinted"],
      correct_index: 2,
      explanation: "Genes on different chromosomes segregate independently.",
      source: "Genetics"
    }
  );

  // --- History (easy) : +5 ---
  bank.History.easy.push(
    {
      question: "Who was executed during the French Revolution and known as the Queen of France?",
      choices: ["Catherine de' Medici", "Marie Antoinette", "Eleanor of Aquitaine", "Anne Boleyn"],
      correct_index: 1,
      explanation: "Marie Antoinette was guillotined in 1793.",
      source: "European History"
    },
    {
      question: "Who was the first President of the United States?",
      choices: ["Thomas Jefferson", "John Adams", "George Washington", "James Madison"],
      correct_index: 2,
      explanation: "George Washington served from 1789 to 1797.",
      source: "American History"
    },
    {
      question: "Stonehenge is located in which country?",
      choices: ["Ireland", "Scotland", "England", "Wales"],
      correct_index: 2,
      explanation: "Stonehenge stands on Salisbury Plain in England.",
      source: "World Heritage"
    },
    {
      question: "Who discovered penicillin in 1928?",
      choices: ["Alexander Fleming", "Louis Pasteur", "Robert Koch", "Joseph Lister"],
      correct_index: 0,
      explanation: "Fleming observed penicillin's antibacterial effects.",
      source: "History of Science"
    },
    {
      question: "The Roman Empire was centered in which city?",
      choices: ["Athens", "Rome", "Carthage", "Alexandria"],
      correct_index: 1,
      explanation: "Rome served as the imperial capital.",
      source: "Ancient History"
    }
  );

  // --- History (med) : +5 ---
  bank.History.med.push(
    {
      question: "Who unified Germany in the 19th century?",
      choices: ["Otto von Bismarck", "Kaiser Wilhelm II", "Metternich", "Ludwig II"],
      correct_index: 0,
      explanation: "Bismarck orchestrated unification through wars and diplomacy.",
      source: "European History"
    },
    {
      question: "Who co-authored 'The Communist Manifesto'?",
      choices: ["Adam Smith", "Karl Marx", "Max Weber", "John Locke"],
      correct_index: 1,
      explanation: "Marx (with Engels) published it in 1848.",
      source: "Political History"
    },
    {
      question: "Who led India's nonviolent independence movement?",
      choices: ["Jawaharlal Nehru", "Subhas Chandra Bose", "Mahatma Gandhi", "B. R. Ambedkar"],
      correct_index: 2,
      explanation: "Gandhi advocated satyagraha and civil disobedience.",
      source: "World History"
    },
    {
      question: "Which treaty formally ended the American Revolutionary War?",
      choices: ["Treaty of Utrecht", "Treaty of Paris (1783)", "Treaty of Ghent", "Jay Treaty"],
      correct_index: 1,
      explanation: "The 1783 Treaty of Paris recognized U.S. independence.",
      source: "American History"
    },
    {
      question: "Which Russian ruler is noted for westernizing reforms?",
      choices: ["Ivan IV", "Peter the Great", "Nicholas II", "Catherine I"],
      correct_index: 1,
      explanation: "Peter the Great modernized Russia in the early 18th century.",
      source: "Russian History"
    }
  );

  // --- History (hard) : +5 ---
  bank.History.hard.push(
    {
      question: "The Thirty Years' War ended with the Peace of:",
      choices: ["Vienna", "Westphalia", "Tilsit", "Augsburg"],
      correct_index: 1,
      explanation: "The Peace of Westphalia was signed in 1648.",
      source: "Early Modern Europe"
    },
    {
      question: "The Great Purge in the 1930s was led by:",
      choices: ["Vladimir Lenin", "Joseph Stalin", "Leon Trotsky", "Nikita Khrushchev"],
      correct_index: 1,
      explanation: "Stalin's purges targeted perceived political enemies.",
      source: "Soviet History"
    },
    {
      question: "The Battle of Lepanto (1571) was fought between the Holy League and:",
      choices: ["Mamluk Sultanate", "Ottoman Empire", "Spanish Empire", "Safavid Empire"],
      correct_index: 1,
      explanation: "The Holy League defeated the Ottoman fleet at Lepanto.",
      source: "Mediterranean History"
    },
    {
      question: "The conventional date for the fall of the Western Roman Empire is:",
      choices: ["410 CE", "431 CE", "455 CE", "476 CE"],
      correct_index: 3,
      explanation: "476 CE marks Romulus Augustulus' deposition.",
      source: "Ancient History"
    },
    {
      question: "Who authored 'The Prince'?",
      choices: ["Niccolò Machiavelli", "Thomas More", "Erasmus", "Francis Bacon"],
      correct_index: 0,
      explanation: "Machiavelli wrote it circa 1513.",
      source: "Political Thought"
    }
  );

  // --- Geography (easy) : +5 ---
  bank.Geography.easy.push(
    {
      question: "What is the capital of Australia?",
      choices: ["Sydney", "Melbourne", "Canberra", "Perth"],
      correct_index: 2,
      explanation: "Canberra is Australia's capital city.",
      source: "World Capitals"
    },
    {
      question: "Which country is famous for tulips and windmills?",
      choices: ["Belgium", "Netherlands", "Denmark", "Sweden"],
      correct_index: 1,
      explanation: "The Netherlands is known for tulips and windmills.",
      source: "World Culture"
    },
    {
      question: "What is the capital of the United States?",
      choices: ["New York", "Los Angeles", "Washington, D.C.", "Chicago"],
      correct_index: 2,
      explanation: "Washington, D.C. is the U.S. capital.",
      source: "World Capitals"
    },
    {
      question: "Rio de Janeiro is a major city in:",
      choices: ["Spain", "Portugal", "Brazil", "Mexico"],
      correct_index: 2,
      explanation: "Rio de Janeiro is in southeastern Brazil.",
      source: "World Cities"
    },
    {
      question: "Spain and Portugal occupy which peninsula?",
      choices: ["Iberian Peninsula", "Balkan Peninsula", "Scandinavian Peninsula", "Apennine Peninsula"],
      correct_index: 0,
      explanation: "They share the Iberian Peninsula.",
      source: "Physical Geography"
    }
  );

  // --- Geography (med) : +5 ---
  bank.Geography.med.push(
    {
      question: "Lake Victoria is associated with the headwaters of which river?",
      choices: ["Congo", "Nile", "Zambezi", "Niger"],
      correct_index: 1,
      explanation: "Lake Victoria contributes to the White Nile.",
      source: "World Rivers"
    },
    {
      question: "Which country spans both Europe and Asia?",
      choices: ["Greece", "Italy", "Turkey", "Morocco"],
      correct_index: 2,
      explanation: "Turkey is a transcontinental country.",
      source: "Political Geography"
    },
    {
      question: "Which river forms part of the U.S.–Mexico border?",
      choices: ["Colorado", "Rio Grande", "Mississippi", "Columbia"],
      correct_index: 1,
      explanation: "The Rio Grande delineates much of the border.",
      source: "North America"
    },
    {
      question: "Addis Ababa is the capital of:",
      choices: ["Eritrea", "Ethiopia", "Somalia", "Kenya"],
      correct_index: 1,
      explanation: "Ethiopia's capital is Addis Ababa.",
      source: "World Capitals"
    },
    {
      question: "Which strait separates Spain from Morocco?",
      choices: ["Bosporus", "Gibraltar", "Hormuz", "Dover"],
      correct_index: 1,
      explanation: "The Strait of Gibraltar connects the Atlantic and Mediterranean.",
      source: "World Straits"
    }
  );

  // --- Geography (hard) : +5 ---
  bank.Geography.hard.push(
    {
      question: "What is the world's largest island (not a continent)?",
      choices: ["New Guinea", "Borneo", "Greenland", "Madagascar"],
      correct_index: 2,
      explanation: "Greenland is the largest island by area.",
      source: "World Records"
    },
    {
      question: "The highest mountain outside Asia is:",
      choices: ["Denali", "Aconcagua", "Elbrus", "Kilimanjaro"],
      correct_index: 1,
      explanation: "Aconcagua (Argentina) is highest outside Asia.",
      source: "Physical Geography"
    },
    {
      question: "Svalbard is a territory of which country?",
      choices: ["Denmark", "Norway", "Iceland", "Sweden"],
      correct_index: 1,
      explanation: "Svalbard is under Norwegian sovereignty.",
      source: "Political Geography"
    },
    {
      question: "Which major South American river flows eastward into the Atlantic?",
      choices: ["Paraná", "Orinoco", "Amazon", "Magdalena"],
      correct_index: 2,
      explanation: "The Amazon flows east to the Atlantic Ocean.",
      source: "World Rivers"
    },
    {
      question: "Which parallel marks the Arctic Circle?",
      choices: ["23.5°N", "66.5°N", "66.5°S", "23.5°S"],
      correct_index: 1,
      explanation: "The Arctic Circle is at about 66.5° north latitude.",
      source: "Cartography"
    }
  );

  // --- Culture (easy) : +5 ---
  bank.Culture.easy.push(
    {
      question: "April 1 is widely known as:",
      choices: ["Labor Day", "April Fools' Day", "Bastille Day", "Boxing Day"],
      correct_index: 1,
      explanation: "It's traditionally a day for lighthearted pranks.",
      source: "Culture"
    },
    {
      question: "Which cuisine is most associated with sushi?",
      choices: ["Chinese", "Japanese", "Korean", "Thai"],
      correct_index: 1,
      explanation: "Sushi is a hallmark of Japanese cuisine.",
      source: "Culinary Arts"
    },
    {
      question: "The Academy Awards are popularly called the:",
      choices: ["Grammys", "Oscars", "Tonys", "Emmys"],
      correct_index: 1,
      explanation: "The Oscars honor achievements in film.",
      source: "Film"
    },
    {
      question: "Which instrument belongs to the brass family?",
      choices: ["Oboe", "Trumpet", "Viola", "Harp"],
      correct_index: 1,
      explanation: "Trumpets are lip-vibrated brass instruments.",
      source: "Music"
    },
    {
      question: "Which festival often features lanterns and mooncakes?",
      choices: ["Diwali", "Mid-Autumn Festival", "Holi", "Nowruz"],
      correct_index: 1,
      explanation: "The Mid-Autumn Festival is celebrated with lanterns and mooncakes.",
      source: "World Culture"
    }
  );

  // --- Culture (med) : +5 ---
  bank.Culture.med.push(
    {
      question: "Who wrote 'The Divine Comedy'?",
      choices: ["Dante Alighieri", "Geoffrey Chaucer", "Boccaccio", "Petrarch"],
      correct_index: 0,
      explanation: "Dante authored the epic poem in the early 14th century.",
      source: "Literature"
    },
    {
      question: "The Louvre Museum is located in:",
      choices: ["Rome", "Paris", "Madrid", "Vienna"],
      correct_index: 1,
      explanation: "The Louvre is in Paris, France.",
      source: "Art"
    },
    {
      question: "Who composed 'The Four Seasons'?",
      choices: ["J.S. Bach", "Antonio Vivaldi", "G.F. Handel", "Haydn"],
      correct_index: 1,
      explanation: "Vivaldi wrote the famous violin concerti.",
      source: "Classical Music"
    },
    {
      question: "Who painted 'The Birth of Venus'?",
      choices: ["Botticelli", "Titian", "Caravaggio", "Raphael"],
      correct_index: 0,
      explanation: "Sandro Botticelli created it in the late 15th century.",
      source: "Renaissance Art"
    },
    {
      question: "Ballet originated during the Renaissance in which country?",
      choices: ["France", "Russia", "Italy", "Germany"],
      correct_index: 2,
      explanation: "Ballet began in Italian courts and later flourished in France and Russia.",
      source: "Dance"
    }
  );

  // --- Culture (hard) : +5 ---
  bank.Culture.hard.push(
    {
      question: "Who composed 'The Rite of Spring'?",
      choices: ["Igor Stravinsky", "Sergei Prokofiev", "Dmitri Shostakovich", "Claude Debussy"],
      correct_index: 0,
      explanation: "Stravinsky's 1913 premiere famously caused a stir.",
      source: "Classical Music"
    },
    {
      question: "Who wrote 'One Hundred Years of Solitude'?",
      choices: ["Mario Vargas Llosa", "Gabriel García Márquez", "Jorge Luis Borges", "Isabel Allende"],
      correct_index: 1,
      explanation: "García Márquez's novel is a landmark of magical realism.",
      source: "Literature"
    },
    {
      question: "Which architect designed Fallingwater?",
      choices: ["Louis Kahn", "Frank Lloyd Wright", "Eero Saarinen", "I.M. Pei"],
      correct_index: 1,
      explanation: "Fallingwater is Wright's iconic house over a waterfall.",
      source: "Architecture"
    },
    {
      question: "André Breton is most associated with which movement?",
      choices: ["Futurism", "Surrealism", "Dada", "Constructivism"],
      correct_index: 1,
      explanation: "Breton authored the Surrealist Manifesto.",
      source: "Art Movements"
    },
    {
      question: "Who wrote 'The Brothers Karamazov'?",
      choices: ["Leo Tolstoy", "Fyodor Dostoevsky", "Anton Chekhov", "Ivan Turgenev"],
      correct_index: 1,
      explanation: "Dostoevsky's novel explores faith, doubt, and morality.",
      source: "Literature"
    }
  );

  // --- Sports (easy) : +5 ---
  bank.Sports.easy.push(
    {
      question: "In soccer, what is it called when a team allows zero goals?",
      choices: ["Hat-trick", "Clean sheet", "Nil-nil", "Shutout win"],
      correct_index: 1,
      explanation: "A 'clean sheet' means conceding no goals.",
      source: "Football (Soccer)"
    },
    {
      question: "How many strikes result in a strikeout in baseball?",
      choices: ["2", "3", "4", "5"],
      correct_index: 1,
      explanation: "Three strikes retire the batter.",
      source: "Baseball"
    },
    {
      question: "In volleyball, a serve that lands untouched is called an:",
      choices: ["Ace", "Block", "Dig", "Spike"],
      correct_index: 0,
      explanation: "An ace scores directly from the serve.",
      source: "Volleyball"
    },
    {
      question: "In golf, 'par' refers to:",
      choices: [
        "The number of putts expected",
        "The expected strokes for a hole",
        "Two under expected strokes",
        "One over expected strokes"
      ],
      correct_index: 1,
      explanation: "Par is the expected number of strokes for a hole.",
      source: "Golf"
    },
    {
      question: "In soccer, outfield players generally may not touch the ball with their:",
      choices: ["Head", "Chest", "Knees", "Hands"],
      correct_index: 3,
      explanation: "Only the goalkeeper can use hands within the penalty area.",
      source: "Football (Soccer)"
    }
  );

  // --- Sports (med) : +5 ---
  bank.Sports.med.push(
    {
      question: "The NBA shot clock is how many seconds?",
      choices: ["24", "30", "35", "40"],
      correct_index: 0,
      explanation: "Teams must attempt a shot within 24 seconds.",
      source: "Basketball"
    },
    {
      question: "In baseball, the distance between bases is:",
      choices: ["60 ft", "75 ft", "90 ft", "100 ft"],
      correct_index: 2,
      explanation: "MLB bases are 90 feet apart.",
      source: "Baseball"
    },
    {
      question: "The FIFA World Cup is held every:",
      choices: ["2 years", "3 years", "4 years", "5 years"],
      correct_index: 2,
      explanation: "The men's tournament is quadrennial.",
      source: "Football (Soccer)"
    },
    {
      question: "In rugby union, a try is worth:",
      choices: ["3 points", "4 points", "5 points", "6 points"],
      correct_index: 2,
      explanation: "A try scores five points (plus conversion opportunity).",
      source: "Rugby"
    },
    {
      question: "In tennis, a standard set is typically won by winning:",
      choices: ["4 games", "5 games", "6 games", "7 games"],
      correct_index: 2,
      explanation: "Players usually need six games and a two-game margin.",
      source: "Tennis"
    }
  );

  // --- Sports (hard) : +5 ---
  bank.Sports.hard.push(
    {
      question: "In chess, the special move involving the king and rook is called:",
      choices: ["Promotion", "En passant", "Castling", "Fork"],
      correct_index: 2,
      explanation: "Castling moves the king two squares and the rook beside it.",
      source: "Chess"
    },
    {
      question: "In baseball pitching stats, WHIP stands for:",
      choices: [
        "Walks and Hits per Inning Pitched",
        "Wins Held in Play",
        "Wild Heaves per Inning Pitched",
        "Walks, Hit-by-pitch, Innings Pitched"
      ],
      correct_index: 0,
      explanation: "WHIP measures base runners allowed per inning.",
      source: "Baseball"
    },
    {
      question: "A 'Golden Slam' in tennis includes four majors and:",
      choices: ["Year-end No.1", "Olympic gold", "Davis Cup", "ATP Finals title"],
      correct_index: 1,
      explanation: "A Golden Slam adds an Olympic gold medal to a calendar-year Slam.",
      source: "Tennis"
    },
    {
      question: "Which of these is a fencing weapon?",
      choices: ["Rapier", "Saber", "Claymore", "Scimitar"],
      correct_index: 1,
      explanation: "Modern fencing uses foil, epee, and saber.",
      source: "Fencing"
    },
    {
      question: "In track cycling, the 1 km time trial is informally called the:",
      choices: ["Pursuit", "Kilo", "Keirin", "Scratch"],
      correct_index: 1,
      explanation: "The 'kilo' is a solo sprint against the clock.",
      source: "Cycling"
    }
  );

  // --- Technology (easy) : +5 ---
  bank.Technology.easy.push(
    {
      question: "What does USB stand for?",
      choices: [
        "Universal Serial Bus",
        "Unified System Bridge",
        "Universal Signal Backbone",
        "User System Bus"
      ],
      correct_index: 0,
      explanation: "USB is a standard for cables and connectors.",
      source: "Hardware"
    },
    {
      question: "Which company develops the Windows operating system?",
      choices: ["Apple", "Google", "Microsoft", "IBM"],
      correct_index: 2,
      explanation: "Microsoft makes Windows.",
      source: "Computing"
    },
    {
      question: "Which web browser is developed by Google?",
      choices: ["Firefox", "Edge", "Safari", "Chrome"],
      correct_index: 3,
      explanation: "Google Chrome is Google's browser.",
      source: "Web"
    },
    {
      question: "Wi-Fi primarily allows devices to:",
      choices: ["Print documents", "Store power", "Connect wirelessly to networks", "Cool the CPU"],
      correct_index: 2,
      explanation: "Wi-Fi provides wireless LAN connectivity.",
      source: "Networking"
    },
    {
      question: "Which device is mainly used to move the cursor on screen?",
      choices: ["Keyboard", "Mouse", "Scanner", "Speaker"],
      correct_index: 1,
      explanation: "A mouse controls cursor movement.",
      source: "Peripherals"
    }
  );

  // --- Technology (med) : +5 ---
  bank.Technology.med.push(
    {
      question: "The OSI model has how many layers?",
      choices: ["4", "5", "7", "9"],
      correct_index: 2,
      explanation: "There are seven layers from Physical to Application.",
      source: "Networking"
    },
    {
      question: "Which SQL clause filters rows based on a condition?",
      choices: ["GROUP BY", "ORDER BY", "WHERE", "JOIN"],
      correct_index: 2,
      explanation: "WHERE restricts rows returned by a query.",
      source: "Databases"
    },
    {
      question: "Which HTTP method retrieves a resource without side effects?",
      choices: ["POST", "PUT", "DELETE", "GET"],
      correct_index: 3,
      explanation: "GET requests are idempotent and safe.",
      source: "Web"
    },
    {
      question: "API stands for:",
      choices: [
        "Applied Program Interface",
        "Advanced Peripheral Integration",
        "Application Programming Interface",
        "Abstracted Protocol Interface"
      ],
      correct_index: 2,
      explanation: "APIs define how software components communicate.",
      source: "Software"
    },
    {
      question: "In Node.js, the package manager commonly used is:",
      choices: ["pip", "gem", "npm", "cargo"],
      correct_index: 2,
      explanation: "npm manages packages and scripts for Node.js projects.",
      source: "Developer Tools"
    }
  );

  // --- Technology (hard) : +5 ---
  bank.Technology.hard.push(
    {
      question: "Which collision resolution technique uses linked lists in hash tables?",
      choices: ["Open addressing", "Double hashing", "Separate chaining", "Linear probing"],
      correct_index: 2,
      explanation: "Separate chaining stores colliding keys in bucket lists.",
      source: "Data Structures"
    },
    {
      question: "Which of the following sorts is in-place and typically unstable?",
      choices: ["Merge sort", "Quick sort", "Counting sort", "Radix sort"],
      correct_index: 1,
      explanation: "Quicksort is in-place and not stable by default.",
      source: "Algorithms"
    },
    {
      question: "An IPv6 address consists of how many bits?",
      choices: ["32", "64", "96", "128"],
      correct_index: 3,
      explanation: "IPv6 uses 128-bit addresses.",
      source: "Networking"
    },
    {
      question: "ECC in cryptography stands for:",
      choices: [
        "Extended Cipher Circuit",
        "Elliptic Curve Cryptography",
        "Encrypted Channel Control",
        "Enhanced Code Casting"
      ],
      correct_index: 1,
      explanation: "ECC uses elliptic curves for public-key cryptography.",
      source: "Cryptography"
    },
    {
      question: "Which structure typically offers average O(1) lookup time?",
      choices: ["Binary search tree", "Heap", "Hash table", "Linked list"],
      correct_index: 2,
      explanation: "Hash tables provide average constant-time lookup.",
      source: "Data Structures"
    }
  );
}


  /**
   * Generate mock user profile
   */
  generateMockProfile() {
    return {
      userId: "mock-user-" + this.generateULID(),
      nickname: "Quiz Master",
      totalGames: 15,
      totalQuestions: 150,
      totalCorrect: 105,
      recentGames: [
        {
          gameId: this.generateULID(),
          score: 8,
          total: 10,
          finishedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          gameId: this.generateULID(),
          score: 6,
          total: 10,
          finishedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          gameId: this.generateULID(),
          score: 9,
          total: 10,
          finishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          gameId: this.generateULID(),
          score: 7,
          total: 10,
          finishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          gameId: this.generateULID(),
          score: 4,
          total: 5,
          finishedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
        }
      ]
    };
  }

  /**
   * Update user profile with new game results
   */
  updateUserProfile(gameResult) {
    this.userProfile.totalGames++;
    this.userProfile.totalQuestions += gameResult.total;
    this.userProfile.totalCorrect += gameResult.score;
    
    // Add to recent games (keep only last 10)
    const newGame = {
      gameId: this.currentGame.gameId,
      score: gameResult.score,
      total: gameResult.total,
      finishedAt: gameResult.finishedAt
    };
    
    this.userProfile.recentGames.unshift(newGame);
    if (this.userProfile.recentGames.length > 10) {
      this.userProfile.recentGames = this.userProfile.recentGames.slice(0, 10);
    }
  }

  /**
   * Generate a mock ULID (Universally Unique Lexicographically Sortable Identifier)
   */
  generateULID() {
    const timestamp = Date.now();
    const randomPart = Math.random().toString(36).substring(2, 15);
    return `${timestamp.toString(36)}${randomPart}`.toUpperCase();
  }

  /**
   * Simulate API delay
   */
  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Reset mock data for testing
   */
  reset() {
    this.gameId = this.generateULID();
    this.currentGame = null;
    this.userProfile = this.generateMockProfile();
  }

  /**
   * Get current game state (for debugging)
   */
  getCurrentGameState() {
    return this.currentGame;
  }

  /**
   * Simulate network error (for testing error handling)
   */
  async simulateNetworkError() {
    await this.delay(1000);
    throw new Error('Network error - please try again');
  }

  /**
   * Simulate authentication error (for testing auth handling)
   */
  async simulateAuthError() {
    await this.delay(500);
    const error = new Error('Authentication required');
    error.status = 401;
    throw error;
  }
}

import os, json, random, time, uuid

def _headers():
    origin = os.getenv("CORS_ORIGIN", "*")
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization,Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    }

def _resp(code, body):
    return {"statusCode": code, "headers": _headers(), "body": json.dumps(body, ensure_ascii=False)}

def _json(event):
    try: return json.loads(event.get("body") or "{}")
    except: return {}

def _path_method(event):
    http = event.get("requestContext", {}).get("http", {})
    return http.get("path", "/"), http.get("method", "GET").upper()

def handler(event, context):  # ← 기본 핸들러
    path, method = _path_method(event)
    if method == "OPTIONS":
        return _resp(200, {})
    if path.endswith("/quiz/new") and method == "POST":
        return quiz_new(_json(event))
    if path.endswith("/quiz/answer") and method == "POST":
        return _resp(200, {"isCorrect": True, "correctIndex": 0, "nextIndex": 1, "finished": False})
    if path.endswith("/quiz/finish") and method == "POST":
        return _resp(200, {"score": 7, "total": 10, "durationSec": 123, "finishedAt": int(time.time())})
    if path.endswith("/user/profile") and method == "GET":
        return _resp(200, {"userId": "demo", "totalGames": 0, "totalQuestions": 0, "totalCorrect": 0, "recentGames": []})
    return _resp(404, {"error": "not found", "path": path, "method": method})

def quiz_new(body):
    DEFAULT_TOPICS = ["Science","History","Geography","Culture","Sports","Tech","Art","Music","Literature","Movies"]
    count = int(body.get("count", 10))
    difficulty = body.get("difficulty", "mixed")

    # subject 또는 topics 어느 쪽이 와도 동작
    topics = body.get("topics")
    subject = body.get("subject")
    if not topics:
        topics = [subject] if subject and subject != "mixed" else DEFAULT_TOPICS

    diffs = ["easy","med","hard"]
    qs = []
    for i in range(count):
        cat = topics[i % len(topics)]
        diff = random.choice(diffs) if difficulty == "mixed" else difficulty
        correct = random.randint(0,3)
        qs.append({
            "category": cat,
            "difficulty": diff,
            "question": f"[{cat}/{diff}] Sample question #{i+1}?",
            "choices": ["Option A","Option B","Option C","Option D"],
            "correct_index": correct,
            "explanation": f"Because {chr(65+correct)} is correct in this stub.",
            "source": None
        })
    return _resp(200, {
        "gameId": str(uuid.uuid4()),
        "questions": qs,
        "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    })

#  런타임이 lambda_function.lambda_handler를 찾을 때도 동작하도록 래핑
def lambda_handler(event, context):
    return handler(event, context)

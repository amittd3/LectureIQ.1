import assert from "node:assert/strict";
import test from "node:test";
import handler from "../api/analyze-schedule.js";

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(value) {
      this.statusCode = value;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
    end() {},
  };
}

function createRequest(accessCode, fileName = "schedule.csv") {
  return {
    method: "POST",
    headers: {
      origin: "http://localhost:5173",
      authorization: `Bearer ${accessCode}`,
      "x-forwarded-for": `test-${Math.random()}`,
    },
    body: {
      fileName,
      base64: Buffer.from("subject,code,day,start,end,room").toString("base64"),
    },
  };
}

test("the schedule API keeps Gemini credentials server-side and validates access", async () => {
  const originalEnvironment = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    SCHEDULE_ACCESS_CODE: process.env.SCHEDULE_ACCESS_CODE,
    NODE_ENV: process.env.NODE_ENV,
  };
  const originalFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = "server-only-test-key";
  process.env.SCHEDULE_ACCESS_CODE = "teacher-test-code-0123456789";
  process.env.NODE_ENV = "test";

  try {
    let capturedOptions;
    globalThis.fetch = async (_url, options) => {
      capturedOptions = options;
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  sessions: [{
                    subject: "Data Structures",
                    code: "CS201",
                    date: "2026-12-07",
                    weekday: "",
                    startTime: "09:00",
                    endTime: "10:00",
                    room: "Room 1",
                  }],
                }),
              }],
            },
          }],
        }),
      };
    };

    const successResponse = createResponse();
    await handler(createRequest("teacher-test-code-0123456789"), successResponse);
    assert.equal(successResponse.statusCode, 200);
    assert.equal(successResponse.body.sessions[0].code, "CS201");
    assert.equal(capturedOptions.headers["x-goog-api-key"], "server-only-test-key");
    assert.equal(JSON.stringify(successResponse.body).includes("server-only-test-key"), false);

    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                sessions: [{
                  subject: "Math",
                  code: "MTH",
                  date: "2026-99-99",
                  weekday: "Monday",
                  startTime: "09:00",
                  endTime: "10:00",
                  room: "Room 1",
                }],
              }),
            }],
          },
        }],
      }),
    });
    const malformedDateResponse = createResponse();
    await handler(
      createRequest("teacher-test-code-0123456789"),
      malformedDateResponse
    );
    assert.equal(malformedDateResponse.statusCode, 422);

    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      throw new Error("Unauthorized requests must not call Gemini.");
    };
    const unauthorizedResponse = createResponse();
    await handler(createRequest("incorrect-code"), unauthorizedResponse);
    assert.equal(unauthorizedResponse.statusCode, 401);
    assert.equal(fetchCalled, false);

    const invalidFileResponse = createResponse();
    await handler(
      createRequest("teacher-test-code-0123456789", "schedule.docx"),
      invalidFileResponse
    );
    assert.equal(invalidFileResponse.statusCode, 400);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

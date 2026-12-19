import { describe, it, expect } from "vitest";
import { noteToFields, typeAnswerInput } from "../domain/sampleNote";

describe("noteToFields", () => {
  it("passes text fields through", () => {
    expect(noteToFields({ term: "猫", reading: "ねこ" })).toEqual({ term: "猫", reading: "ねこ" });
  });

  it("joins tags with commas, and an empty list becomes an empty field", () => {
    expect(noteToFields({ Tags: ["animals", "noun"] }).Tags).toBe("animals, noun");
    expect(noteToFields({ Tags: [] }).Tags).toBe("");
  });

  it("renders each audio file as a hidden <audio> plus a play button", () => {
    const { audio } = noteToFields({ audio: ["a.mp3", "b.mp3"] });
    expect(audio).toContain('<audio class="dn" id="audio0" src="a.mp3" controls ></audio>');
    expect(audio).toContain('<audio class="dn" id="audio1" src="b.mp3" controls ></audio>');
    expect(audio.match(/class="play-button"/g)).toHaveLength(2);
  });

  it("an empty audio list is an empty field", () => {
    expect(noteToFields({ audio: [] }).audio).toBe("");
  });

  it("wraps a picture in <img>, and an empty picture stays empty (no broken <img src=\"\">)", () => {
    expect(noteToFields({ picture: "cat.jpg" }).picture).toBe('<img src="cat.jpg" />');
    expect(noteToFields({ picture: "" }).picture).toBe("");
  });

  it("keeps the raw-placeholder sample card's values as text", () => {
    expect(noteToFields({ picture: "{{picture}}" }).picture).toBe("{{picture}}");
  });

  it("treats missing values as empty", () => {
    expect(noteToFields({ reading: null, x: undefined })).toEqual({ reading: "", x: "" });
  });
});

describe("typeAnswerInput", () => {
  it("renders Anki's typeans input", () => {
    expect(typeAnswerInput("term", "")).toBe('<input type="text" id="typeans" class="input-field" />');
  });

  it("takes the placeholder from #input-container", () => {
    const template = '<div  id="input-container"\n  class="x" placeholder="Type the reading">{{type:term}}</div>';
    expect(typeAnswerInput("term", template)).toContain('placeholder="Type the reading"');
  });
});

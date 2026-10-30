// Shared seeds for every place the Command Lab and C++ Lab appear, so the
// standalone page and the in-lesson slide-over start from the same sandbox.

export const TERMINAL_STARTER_FILES = {
  "/notes.txt":
    "Welcome to the Academy terminal.\nPractice commands safely here.\nTry searching for the word practice.\n",
  "/projects/readme.txt":
    "Project: build a helpful robot.\nStatus: planning\nOwner: learning team\n",
  "/projects/todo.txt":
    "1. Sketch the robot\n2. Choose sensors\n3. Test the movement\n",
  "/app.py": 'print("Hello from app.py")\n',
};

export const TERMINAL_CODE_SUGGESTIONS = [
  "python",
  'print("Hello")',
  "python app.py",
];

export const CPP_STARTER = [
  "#include <iostream>",
  "",
  "int main() {",
  '  std::cout << "Hello from C++!" << std::endl;',
  "  return 0;",
  "}",
].join("\n");

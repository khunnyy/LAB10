import express, { Request, Response } from "express";
import session from "express-session";
import path from "path";
import { seedUsers, todoItems, addTodo, deleteTodo } from "./data/seed";
import { requireLogin } from "./middleware/requireLogin";

const app = express();
const PORT = 3000;

/** Step 1: Express + EJS + Static */
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "views"));

app.use(express.static(path.join(process.cwd(), "public")));

/** Step 2: Session (MemoryStore) */
app.use(
  session({
    secret: "replace-with-a-strong-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 1000,
    },
  })
);

/** Home (Login page) */
app.get("/", (req: Request, res: Response) => {
  const query = req.query.q;

  let error = "";

  if (query === "invalid") {
    error = "Invalid username or password";
  } else if (query === "need-login") {
    error = "Please login first";
  }

  res.render("index", { error });
});

/** Step 3: Login */
app.post("/login", (req: Request, res: Response) => {
  const username = (req.body.username ?? "").toString().trim();
  const password = (req.body.password ?? "").toString();

  const user = seedUsers.find(
    (u) => u.username === username && u.password === password
  );

  if (!user) return res.redirect("/?q=invalid");

  req.session.userId = user.id;
  req.session.username = user.username;

  res.redirect("/todos");
});

/** Step 5: ToDo Page (Protected) */
app.get("/todos", requireLogin, (req: Request, res: Response) => {
  res.render("list", {
    listTitle: "Today",
    items: todoItems,
    username: req.session.username,
  });
});

/** Add item (Protected) */
app.post("/add", requireLogin, (req: Request, res: Response) => {
  const name = (req.body.newItem ?? "").toString().trim();

  if (name) addTodo(name);

  res.redirect("/todos");
});

/** Delete item (Protected) */
app.post("/delete", requireLogin, (req: Request, res: Response) => {
  const id = Number(req.body.checkbox);

  if (!Number.isNaN(id)) deleteTodo(id);

  res.redirect("/todos");
});

/** Step 6: Logout */
app.post("/logout", requireLogin, (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
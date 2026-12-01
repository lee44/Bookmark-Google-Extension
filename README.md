# 📚 Smart Bookmark Manager - Chrome Extension

A powerful and customizable Chrome Extension to supercharge your bookmark management. Built with **React**, **TypeScript**, **TailwindCSS**, and **Vite**, this extension provides a fast and modern user experience.

## ✨ Features

- 🔖 **Automatic Bookmark Renaming**  
  Use custom rules to rename new bookmarks based on title, URL, or domain patterns.

- 🧹 **Duplicate Bookmark Remover**  
  Detect and delete bookmarks with identical URLs.

- 🗂️ **Empty Folder Cleanup**  
  Automatically removes folders that no longer contain any bookmarks.

- 🧽 **Folder Cleaner**  
  Clean all bookmarks within a selected folder with one click.

- 🎨 **Customizable Themes**  
  Choose from multiple UI themes to personalize your experience.

- 🛡️ **Maintenance Center**
  Preview bulk renames, test rules, search and move bookmarks, scan link health, review relaxed duplicate matches, create full JSON backups, undo operations, and schedule maintenance reminders.

---

## 🧰 Tech Stack

- ⚛️ **React** - UI Library
- 🟦 **TypeScript** - Type safety
- 🎨 **TailwindCSS** - Utility-first CSS framework
- ⚡ **Vite** - Next-generation frontend tooling for fast development

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/en/)
- [Yarn](https://yarnpkg.com/) or [npm](https://www.npmjs.com/)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-username/smart-bookmark-manager.git
   cd smart-bookmark-manager

   ```

2. **Install dependencies**

   ```bash
   yarn install
   # or
   npm install
   ```

3. **Build the extension**

   ```bash
   yarn build
   # or
   npm run build
   ```

   Run the automated checks before loading the extension:

   ```bash
   npm test
   npm run lint
   ```

4. **Run the extension**

   ```bash
   yarn dev
   # or
   npm run dev
   ```

5. **Open the extension in Chrome**

- Navigate to `chrome://extensions/` in your browser and enable the extension.
- Enable "Developer mode"
- Click "Load unpacked"
- Select the dist folder

6. **Customize the extension**

   Customize the extension according to your preferences.

7. **Have fun!**

## 📄 Custom Rule Format

You can define custom rules in the options panel using:

- Pattern Matching: Regex for titles or URLs

- Domain Filters: Apply rules only to certain domains

- Exclusion Rules: Prevent renaming under specific conditions

## 🎨 Themes

Choose from several built-in themes such as:

- light

- dark

- cupcake

- synthwave

- dracula

...and many more (powered by [daisyUI](https://daisyui.com/))

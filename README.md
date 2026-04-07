# Bayt Salem

## Firebase Setup

To set up Firebase for this project, follow these steps:

1.  **Create a Firebase Project**: Go to [console.firebase.google.com](https://console.firebase.google.com/) and create a new project.
2.  **Enable Firestore**: In the Firebase console, go to **Firestore Database** and click **Create database**. Choose **Native mode** and select a location.
3.  **Enable Google Sign-In**: Go to **Authentication** > **Sign-in method**, click **Add new provider**, and select **Google**. Enable it and save.
4.  **Get Client Configuration**: Go to **Project settings** > **General**. Under **Your apps**, click the `</>` icon to add a web app. Copy the `firebaseConfig` values and add them to your `.env` file (using the `VITE_FIREBASE_*` keys).
5.  **Download Service Account JSON**: Go to **Project settings** > **Service accounts**. Click **Generate new private key** to download the JSON file. Copy the entire content of this file and set it as the `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable.
6.  **Seed the Database**: To populate your Firestore with products and sellers, run the following command in your terminal:
    ```bash
    node seed_firebase.js
    ```
    *Note: Ensure you have set the `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable or have a `serviceAccount.json` file in the root directory.*

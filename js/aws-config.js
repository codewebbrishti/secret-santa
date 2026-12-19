
import { Amplify } from "aws-amplify";

Amplify.configure({
    Auth: {
        Cognito: {
            userPoolId: "ap-southeast-2_wwiWyksS9",
            userPoolClientId: "57j7udhjuj4pm10pacbmvu0g0",

            loginWith: {
                email: true
            }
        }
    }
});

console.log("Cognito configured successfully!");

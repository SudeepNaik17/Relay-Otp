import  { OAuth2Client} from 'google-auth-library';

let googleClient;

export function getGoogleClient(){
    if(googleClient) return googleClient;

    const clientId=process.env.GOOGLE_CLIENT_ID;
    if(!clientId){
        throw new Error("Client id is missing!");
    }
    googleClient= new OAuth2Client(clientId);
    return googleClient;
}
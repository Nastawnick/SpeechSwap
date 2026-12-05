import { UserMessage, getCookie, ChatAPI, ChatRender, ChatManager, Page} from "./modules.js";

//'csrftoken'

const checkButton = document.getElementById('check-btn');
const textArea = document.getElementById('user-answer');
const taskFromServer = document.getElementById('request-text');

const api = new ChatAPI('/message');
const chat = new ChatRender(checkButton, textArea, taskFromServer, 0);

const inputField = document.getElementById('user-answer');
const chatManager = new ChatManager(api, chat);

const firstMessage = new UserMessage('');


// chatManager.send(firstMessage) 
//Это неправильно - заглушка, нужно сделать так, 
//чтобы при загрузке страницы сразу же отправлялся 
// запрос на сервер и получался первый вопрос. Но пока что так.

inputField.addEventListener('keydown', function(event){
    if (event.key=='Enter'){
        if (inputField.value.trim() === '') return;
        const userAnswer = new UserMessage(inputField.value);
        chatManager.send(userAnswer)
    }
})

const nextButton = document.getElementById('next-btn')
nextButton.addEventListener('click', () => chatManager.next_page()) //?


const prevButton = document.getElementById('prev-btn')
prevButton.addEventListener('click', () => chatManager.prev_page())
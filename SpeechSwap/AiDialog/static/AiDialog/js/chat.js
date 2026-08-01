function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const chat = document.getElementById('chat')

function addMessage(text, sender){
    const message = document.createElement('div')

    message.className = `message ${sender}`;

    const info = document.createElement('span')

    info.className = `text`
    info.textContent = text

    message.appendChild(info);
    chat.appendChild(message);

    chat.scrollTop = chat.scrollHeight;
}

inputField = document.getElementById('chat-input');
button = document.getElementById('enter-btn');

function handleInput(){
    inputField = document.getElementById('chat-input');
    const text = inputField.value;
    if (inputField.value.trim()!==''){
        addMessage(text,'bot-2');
        inputField.value = '';

        fetch('/dialog/message',{
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify(
                {message: text}
            )
        })
        .then(response => {
            const data = response.json()
            return data;
        })
        .then(data => {
            console.log(data)
            addMessage(data['response']['answer_on_russian'], 'bot-1')
        })
        inputField.focus()
    }
    else{
        console.log('Пустой ввод')
    }
}

button.addEventListener('click', function(event){
    handleInput()
})

inputField.addEventListener('keydown', function(event){
    if (event.key=='Enter'){
        event.preventDefault();
        handleInput()
    }

})

//for (let i = 0; i<30; i++){
//    const sender = 'bot-' + (i%2+1)
//    const string = 'Hi, I am ' + sender
//    addMessage(string, sender);
//}

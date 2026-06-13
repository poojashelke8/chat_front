import React,{useEffect, useState} from 'react'
import axios from 'axios';

const Chat_screen = ({ receiverId }) => {
  const curr_user_id = 1;
  const[messages,setMessages] = useState([])




    useEffect(() => {
    if (!receiverId) return

    const fetchMessages = async () => {
        const res = await axios.get(`http://127.0.0.1:8002/${curr_user_id}/${receiverId}`)
        setMessages(res.data.details)
        console.log(res.data)
    }

    fetchMessages()
}, [receiverId])
    
  return (
    <div>
    <div>Chat_screen - {receiverId}</div>
{messages.map((msg) => (
        <div key={msg.id} >
            <p>{msg.content}</p>
            </div> ))}
    </div>
  )
}

export default Chat_screen
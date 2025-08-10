import { useState, useEffect, useRef } from 'react';
import { aiAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { FiSend, FiLoader, FiTrash2, FiStar } from 'react-icons/fi';
import { format } from 'date-fns';

const AIChat = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState('gpt-3.5-turbo');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await aiAPI.generateChat(input.trim(), { model });
      
      const aiMessage = {
        id: response.data.id,
        type: 'ai',
        content: response.data.response,
        timestamp: new Date(response.data.createdAt),
        metadata: response.data.metadata
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      toast.error('Failed to generate AI response');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this response?')) {
      return;
    }

    try {
      await aiAPI.deleteResponse(id);
      setHistory(prev => prev.filter(item => item._id !== id));
      toast.success('Response deleted successfully');
    } catch (error) {
      toast.error('Failed to delete response');
    }
  };

  const handleRate = async (id, rating) => {
    try {
      await aiAPI.rateResponse(id, rating);
      setHistory(prev =>
        prev.map(item =>
          item._id === id ? { ...item, rating } : item
        )
      );
      toast.success('Rating updated');
    } catch (error) {
      toast.error('Failed to update rating');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">AI Response History</h1>
        
        {/* Filter */}
        <div className="flex space-x-4">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Types</option>
            <option value="text">Text</option>
            <option value="image">Image</option>
            <option value="code">Code</option>
          </select>
        </div>
      </div>

      {/* History List */}
      <div className="space-y-4">
        {history.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No AI responses found.</p>
          </div>
        ) : (
          history.map((item) => (
            <div key={item._id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    item.type === 'text' ? 'bg-blue-100 text-blue-800' :
                    item.type === 'image' ? 'bg-green-100 text-green-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {item.type}
                  </span>
                  <span className="text-sm text-gray-500">
                    {format(new Date(item.createdAt), 'MMM dd, yyyy HH:mm')}
                  </span>
                  <span className="text-sm text-gray-500">
                    {item.model}
                  </span>
                </div>
                
                <button
                  onClick={() => handleDelete(item._id)}
                  className="text-red-500 hover:text-red-700 transition-colors"
                >
                  <FiTrash2 size={16} />
                </button>
              </div>

              {/* Content */}
              <div className="mb-4">
                <div className="mb-3">
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Prompt:</h3>
                  <p className="text-gray-600 bg-gray-50 p-3 rounded">{item.prompt}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Response:</h3>
                  <div className="text-gray-800 bg-blue-50 p-3 rounded whitespace-pre-wrap">
                    {item.response}
                  </div>
                </div>
              </div>

              {/* Metadata and Rating */}
              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  {item.metadata?.tokens?.total && (
                    <span>{item.metadata.tokens.total} tokens</span>
                  )}
                  {item.metadata?.processingTime && (
                    <span>{item.metadata.processingTime}ms</span>
                  )}
                </div>
                
                <div className="flex items-center space-x-1">
                  <span className="text-sm text-gray-500 mr-2">Rate:</span>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => handleRate(item._id, rating)}
                      className={`p-1 rounded ${
                        item.rating >= rating
                          ? 'text-yellow-400'
                          : 'text-gray-300 hover:text-yellow-400'
                      }`}
                    >
                      <FiStar size={16} fill={item.rating >= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center items-center space-x-4 mt-8">
          <button
            onClick={() => fetchHistory(currentPage - 1)}
            disabled={currentPage === 1}
            className="flex items-center space-x-1 px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            <FiChevronLeft size={16} />
            <span>Previous</span>
          </button>
          
          <span className="text-sm text-gray-600">
            Page {currentPage} of {pagination.pages}
          </span>
          
          <button
            onClick={() => fetchHistory(currentPage + 1)}
            disabled={currentPage === pagination.pages}
            className="flex items-center space-x-1 px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            <span>Next</span>
            <FiChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default AIChat;